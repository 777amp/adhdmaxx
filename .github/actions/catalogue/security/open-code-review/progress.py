"""Safe, best-effort live OCR progress; only aggregate counters leave the runner."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

BILLING = re.compile(
    r"insufficient[_ -](credits|balance|funds|quota)|credit balance too low|"
    r"payment required|out of credits|billing hard limit|HTTP[ /]+402|status([ :=]+)402",
    re.I,
)


def child_env():
    return {k: v for k, v in os.environ.items() if k != "BARK_KEY"}


def read_json(path):
    try:
        obj = json.loads(path.read_text(encoding="utf-8"))
        return obj if isinstance(obj, dict) else {}
    except (OSError, ValueError):
        return {}


def count(value):
    return value if type(value) is int and value >= 0 else None


def notify(title, body, final=False):
    key = os.environ.get("BARK_KEY", "")
    if not key:
        return
    repo = os.environ.get("GITHUB_REPOSITORY", "")
    url = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{repo}/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}"
    data = urllib.parse.urlencode({
        "title": f"OCR: {title}",
        "body": f"{repo} · run #{os.environ.get('GITHUB_RUN_NUMBER', '?')}\n{body}",
        "group": "GitHub Actions",
        "level": "active" if final or title != "Progress" else "passive",
        "url": url,
        "ttl": "600",
    }).encode()
    try:
        request = urllib.request.Request(
            "https://api.day.app/" + urllib.parse.quote(key, safe=""), data=data, method="POST"
        )
        with urllib.request.urlopen(request, timeout=8) as response:
            payload = json.loads(response.read(4096))
            if payload.get("code") != 200:
                raise ValueError("Bark rejected request")
    except Exception:
        # Never print request URLs, server response bodies, or exception text.
        print("OCR progress: Bark delivery failed (scan unaffected).", flush=True)


def snapshot(home):
    result = {}
    selected = count(read_json(home / "selection.json").get("reviewable_count"))
    if selected is not None:
        result["selected"] = selected
    try:
        journals = [(p.stat().st_mtime, p) for p in (home / "sessions").glob("*/*.jsonl")
                    if re.fullmatch(r"[A-Za-z0-9_-]+", p.stem)]
        if not journals:
            return result
        modified, journal = max(journals)
        result["journal_idle_seconds"] = max(0, int(time.time() - modified))
        process = subprocess.run(
            ["ocr", "session", "show", "--json", journal.stem],
            capture_output=True, text=True, timeout=5, check=True, env=child_env(),
        )
        summary = json.loads(process.stdout).get("summary") or {}
        for field in ("completed_files", "reused_files", "failed_files", "waived_files", "total_comments"):
            value = count(summary.get(field))
            if value is not None:
                result[field] = value
        total = count(summary.get("selected_files"))
        if total:
            result["selected"] = total
    except (OSError, ValueError, AttributeError, subprocess.SubprocessError):
        pass
    return result


def describe(data):
    selected = data.get("selected")
    completed = data.get("completed_files")
    parts = []
    if completed is not None:
        parts.append(f"{completed}" + (f"/{selected}" if selected is not None else "") + " files reviewed")
        for field, label in (("reused_files", "reused"), ("failed_files", "failed"), ("waived_files", "waived")):
            if data.get(field):
                parts.append(f"{data[field]} {label}")
        if "total_comments" in data:
            parts.append(f"{data['total_comments']} saved findings")
    else:
        parts.append(f"{selected} files selected; awaiting checkpoint" if selected is not None else "Awaiting OCR checkpoints")
    if "journal_idle_seconds" in data:
        idle = data["journal_idle_seconds"]
        parts.append(f"journal last changed {idle}s ago")
        if idle >= 180:
            parts.append("no recent journal activity; OCR may still be waiting on its model")
    return " · ".join(parts)


def progress(home, report_dir, stage, started, push=False):
    data = snapshot(home)
    elapsed = int(time.monotonic() - started)
    body = f"{stage} · {elapsed // 60}m {elapsed % 60}s · {describe(data)}"
    print("OCR progress: " + body, flush=True)
    try:
        with (report_dir / "progress.jsonl").open("a", encoding="utf-8") as file:
            file.write(json.dumps({"stage": stage, "elapsed_seconds": elapsed, **data}) + "\n")
    except OSError:
        pass
    if push:
        notify("Progress", body)


def watch(home, report_dir, stage, command):
    started = time.monotonic()
    if not os.environ.get("BARK_KEY"):
        print("OCR progress: BARK_DEVICE_KEY missing; logging locally only.", flush=True)
    # The model/CLI never receives the Bark key.
    process = subprocess.Popen(command, env=child_env())
    try:
        initial = describe(snapshot(home))
        notify("Started", f"{stage} · {initial}")
        next_tick = started + 60
        tick = 0
        while True:
            try:
                status = process.wait(timeout=max(0, next_tick - time.monotonic()))
                return status if status >= 0 else 128 - status
            except subprocess.TimeoutExpired:
                tick += 1
                progress(home, report_dir, stage, started, push=tick % 2 == 0)
                next_tick += 60
    finally:
        if process.poll() is None:
            process.terminate()


def final(report_dir, upload, scan_outcome):
    report = read_json(report_dir / "review.json") if report_dir else {}
    state = (report.get("workflow") or {}).get("status", "unavailable")
    if state not in {"complete", "partial", "failed", "preview", "skipped"}:
        state = "unavailable"
    parts = [f"Review: {state}"]
    if report:
        parts.append(f"{len(report.get('comments') or [])} findings")
        reviewed = count((report.get("summary") or {}).get("files_reviewed"))
        if reviewed is not None:
            parts.append(f"{reviewed} files reviewed")
        if report.get("reviewable_count") is not None and state == "preview":
            parts.append(f"{count(report['reviewable_count'])} files selected")
        if (report.get("summary") or {}).get("budget_exceeded"):
            parts.append("Token budget reached")
    if report_dir:
        try:
            for name in ("scan.log", "fallback.log"):
                path = report_dir / name
                if path.is_file():
                    with path.open(encoding="utf-8", errors="replace") as file:
                        if any(BILLING.search(line) for line in file):
                            parts.append("Billing/credit error detected")
                            break
        except OSError:
            pass
    parts.append("Report artifact uploaded" if upload == "success" else "Report artifact not confirmed")
    if scan_outcome not in ("success", ""):
        parts.append("Scan did not complete successfully")
    title = "Finished" if state in {"complete", "preview", "skipped"} and upload == "success" else "Review needs attention"
    notify(title, " · ".join(parts), final=True)


if __name__ == "__main__":
    if sys.argv[1] == "watch":
        sys.exit(watch(Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4], sys.argv[5:]))
    if sys.argv[1] == "final":
        final(Path(sys.argv[2]) if sys.argv[2] else None, sys.argv[3], sys.argv[4])
