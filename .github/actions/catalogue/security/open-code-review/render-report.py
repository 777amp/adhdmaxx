import json
import os
from pathlib import Path
import re
import sys
import subprocess


def inline(value):
    text = " ".join(str(value).split())
    fence = "`" * (1 + max(map(len, re.findall(r"`+", text)), default=0))
    return f"{fence} {text} {fence}"


def text_block(value):
    text = str(value).strip()
    fence = "`" * max(3, 1 + max(map(len, re.findall(r"`+", text)), default=0))
    return f"{fence}text\n{text}\n{fence}"


def preview_lines(report):
    yield f"Files selected: {report.get('reviewable_count', 0)}"
    yield f"Files excluded: {report.get('excluded_count', 0)}"
    yield ""
    yield "Preview only. No model was called."
    for heading, selected in (("Selected files", True), ("Excluded files", False)):
        files = [entry for entry in (report.get("files") or []) if entry.get("will_review") is selected]
        if files:
            yield f"\n## {heading}\n"
        for entry in files:
            reason = entry.get("exclude_reason")
            suffix = f" ({inline(reason)})" if reason else ""
            yield f"- {inline(entry.get('path', 'Unknown file'))}{suffix}"


def review_lines(report):
    state = str(report.get("status", "unknown"))
    yield f"Status: {state if state.isidentifier() else 'see JSON report'}"
    comments = report.get("comments") or []
    warnings = report.get("warnings") or []
    yield f"Findings: {len(comments)}"
    if (report.get("summary") or {}).get("budget_exceeded"):
        yield "\nThe scan stopped early after reaching its token budget."
    llm = report.get("llm") or {}
    if llm.get("model"):
        yield f"Model: {inline(llm.get('provider', ''))} / {inline(llm['model'])}"

    overview = report.get("project_summary") or report.get("message")
    if overview:
        yield "\n## Overview\n"
        yield text_block(overview)

    for comment in comments:
        path = comment.get("path", "Unknown file")
        start = comment.get("start_line")
        end = comment.get("end_line")
        if type(start) is int and start > 0:
            path = f"{path}:{start}"
            if type(end) is int and end > start:
                path = f"{path}–{end}"
        yield f"\n### {inline(comment.get('severity') or 'unrated')} · {inline(path)}\n"
        if comment.get("content"):
            yield text_block(comment["content"])
        if comment.get("suggestion_code"):
            yield "\nSuggested change\n"
            yield text_block(comment["suggestion_code"])

    if warnings:
        yield "\n## Warnings\n"
        for warning in warnings:
            if warning.get("file"):
                yield inline(warning["file"])
            yield text_block(warning.get("message") or warning.get("type") or "See JSON report.")


def read_report(path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else None
    except (OSError, ValueError):
        return None


def objects(value):
    return [item for item in value if isinstance(item, dict)] if isinstance(value, list) else []


def recover_comments(home):
    """Read persisted comments through OCR, without exporting raw transcripts."""
    comments = []
    for journal in sorted((home / "sessions").glob("*/*.jsonl")):
        if not re.fullmatch(r"[A-Za-z0-9_-]+", journal.stem):
            continue
        try:
            result = subprocess.run(
                ["ocr", "session", "comments", "--json", journal.stem],
                capture_output=True, text=True, timeout=30, check=True,
            )
            comments.extend(objects(json.loads(result.stdout)))
        except (OSError, ValueError, subprocess.SubprocessError):
            continue
    return comments


def merge_comments(*groups):
    seen = set()
    merged = []
    for group in groups:
        for comment in objects(group):
            key = json.dumps([comment.get(k) for k in
                ("path", "start_line", "end_line", "content", "suggestion_code")],
                sort_keys=True)
            if key not in seen:
                seen.add(key)
                merged.append(comment)
    return merged


def finalize(report_dir, preview):
    path = report_dir / "review.json"
    original = read_report(path)
    primary = read_report(report_dir / "primary.json")
    outcome = os.environ.get("SCAN_OUTCOME", "unknown")
    exit_code = os.environ.get("SCAN_EXIT_CODE", "")
    fallback = os.environ.get("FALLBACK_ATTEMPTED") == "true"
    report = dict(original or primary or {})
    native_status = report.get("status", "unknown")
    for name in ("summary", "llm"):
        if not isinstance(report.get(name), dict):
            report[name] = {}
    report["comments"] = objects(report.get("comments"))
    report["warnings"] = objects(report.get("warnings"))
    if preview:
        report["files"] = objects(report.get("files"))
    budget_exceeded = bool(report["summary"].get("budget_exceeded"))
    complete = (outcome == "success" and original is not None and
                (preview or native_status in ("success", "complete", "skipped")) and
                not budget_exceeded and not report["warnings"])
    recovered = 0
    if not complete and not preview:
        before = len(report["comments"])
        home = os.environ.get("OCR_HOME")
        session_comments = recover_comments(Path(home)) if home else []
        report["comments"] = merge_comments(
            report["comments"], (primary or {}).get("comments"), session_comments)
        recovered = len(report["comments"]) - before
    reviewed = report["summary"].get("files_reviewed", 0)
    has_progress = (bool(report["comments"]) or
                    (isinstance(reviewed, int) and reviewed > 0) or
                    native_status in ("partial", "completed_with_warnings") or
                    (preview and bool(report.get("files"))))
    state = ("preview" if preview else "skipped" if native_status == "skipped" else "complete") if complete else ("partial" if has_progress else "failed")
    report["status"] = native_status if native_status != "unknown" else state
    report["workflow"] = {
        "status": state, "scan_outcome": outcome,
        "exit_code": int(exit_code) if exit_code.isdigit() else None,
        "native_status": native_status,
        "fallback_attempted": fallback,
        "recovered_findings": recovered,
        "final_json_available": original is not None,
    }
    if original is None and path.exists():
        path.rename(report_dir / "review.invalid.json")
    if state in ("partial", "failed"):
        report["warnings"].append({"message":
            "Scan did not establish complete coverage. Saved findings may be incomplete; see the workflow logs."})
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def main():
    report_dir = Path(sys.argv[1])
    preview = sys.argv[2] == "true"
    report = finalize(report_dir, preview)
    status = report["workflow"]["status"]
    run_url = f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}/actions/runs/{os.environ['GITHUB_RUN_ID']}"
    heading = "Open Code Review preview" if preview else "Open Code Review"
    lines = [
        f"# {heading}",
        "",
        f"[Workflow run]({run_url})",
        f"Commit: {inline(os.environ['GITHUB_SHA'])}",
        f"Folder: {inline(sys.argv[3])}",
        f"Workflow result: **{status.upper()}**",
        f"Recovered findings: {report['workflow']['recovered_findings']}",
        f"Fallback attempted: {'yes' if report['workflow']['fallback_attempted'] else 'no'}",
        "",
    ]
    if status in ("partial", "failed"):
        lines.append("**Incomplete scan. Do not interpret missing findings as a clean review.**")
    if not preview or report["workflow"]["final_json_available"]:
        lines.extend(preview_lines(report) if preview else review_lines(report))
    (report_dir / "review.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
        summary.write(f"## {heading}\n\n")
        summary.write(f"Workflow result: **{status.upper()}**\n\n")
        if preview:
            summary.write(f"Files selected: {report.get('reviewable_count', 0)}\n")
        else:
            status = str(report.get("status", "unknown"))
            summary.write(f"Status: {status if status.isidentifier() else 'see report'}\n")
            summary.write(f"Findings: {len(report.get('comments') or [])}\n")
            summary.write(f"Warnings: {len(report.get('warnings') or [])}\n")
            if (report.get("summary") or {}).get("budget_exceeded"):
                summary.write("\nThe scan stopped early after reaching its token budget.\n")


if __name__ == "__main__":
    main()
