"""Manual full-codebase review runner. Only selected tracked files reach the reviewers."""
import json
import os
import re
from pathlib import Path
import signal
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

GURU_SHA = "539377d9301f5b13280ef2df0bd4c92ce2281963"
REPOLENS_VERSION = "1.3.1"
BASE_URLS = {
    "openrouter": "https://openrouter.ai/api/v1",
    "vercel": "https://ai-gateway.vercel.sh/v1",
    "kilo": "https://ai-gateway.kilo.ai/api/v1",
    "openai": "https://api.openai.com/v1",
}
EXCLUDED_DIRS = {
    ".git", ".reviews", "analysis", ".opencodereview", ".repolens", ".code-review",
    "node_modules", "vendor", ".expo", ".cache", ".turbo", "dist", "web-build",
    "coverage", "build", "Pods", ".gradle", "__snapshots__",
}
EXCLUDED_NAMES = {"package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml",
                  "yarn.lock", "bun.lock", "bun.lockb", ".npmrc", ".netrc"}
EXCLUDED_SUFFIXES = {".zip", ".wasm", ".png", ".jpg", ".jpeg", ".gif", ".pdf",
                     ".ico", ".woff", ".woff2", ".ttf", ".p12", ".pem", ".key",
                     ".pfx", ".keystore", ".jks", ".map"}
MAX_FILE = 512 * 1024


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def read_json(path):
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def env_without_keys():
    # Review subprocesses do not inherit arbitrary Actions credentials or tokens.
    allowed = {"PATH", "LANG", "LC_ALL", "LC_CTYPE", "TZ", "TMPDIR", "TMP", "TEMP",
               "SSL_CERT_FILE", "SSL_CERT_DIR", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE"}
    env = {k: v for k, v in os.environ.items() if k in allowed}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL="/dev/null",
               GIT_TERMINAL_PROMPT="0")
    return env


def snapshot(root, target, folder):
    root = root.resolve()
    scope = Path(folder)
    if scope.is_absolute() or ".." in scope.parts:
        raise ValueError("Folder must be repository-relative")
    commit = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"],
                                     text=True).strip()
    expected = os.getenv("GITHUB_SHA", "")
    if expected and commit != expected:
        raise ValueError("Checked-out commit does not match GITHUB_SHA")
    if scope != Path("."):
        kind = subprocess.run(["git", "-C", str(root), "cat-file", "-t",
                               f"{commit}:{scope.as_posix()}"], capture_output=True, text=True)
        if kind.returncode or kind.stdout.strip() != "tree":
            raise ValueError("Folder must be a tracked directory in the reviewed commit")
    target.mkdir(parents=True, exist_ok=False)
    raw = subprocess.check_output(["git", "-C", str(root), "ls-tree", "-r", "-l", "-z", commit])
    selected = []
    for entry in raw.split(b"\0"):
        if not entry:
            continue
        metadata, name_bytes = entry.split(b"\t", 1)
        mode, kind, oid, size = metadata.split()
        if kind != b"blob" or mode not in {b"100644", b"100755"}:
            continue
        rel = Path(os.fsdecode(name_bytes))
        if not rel.is_relative_to(scope) or any(p in EXCLUDED_DIRS for p in rel.parts):
            continue
        # Review first-party GitHub automation but avoid vendored catalogue copies.
        if rel.parts[:2] == (".github", "actions") and scope == Path("."):
            continue
        if ((rel.name in EXCLUDED_NAMES and not (os.getenv("REVIEW_TOOL") == "repolens" and rel.name in {"package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock"})) or rel.name.startswith(".env")
                or rel.suffix.lower() in EXCLUDED_SUFFIXES
                or rel.name.endswith((".min.js", ".min.css"))
                or int(size) > MAX_FILE):
            continue
        contents = subprocess.check_output(["git", "-C", str(root), "cat-file",
                                            "blob", oid.decode("ascii")])
        try:
            if b"\0" in contents or not contents:
                continue
            contents.decode("utf-8")
        except UnicodeError:
            continue
        dest = target / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(contents)
        selected.append(rel.as_posix())
    if not selected:
        raise ValueError("No eligible tracked files in requested folder")
    env = env_without_keys()
    subprocess.run(["git", "init", "-q", str(target)], check=True, env=env)
    subprocess.run(["git", "-C", str(target), "add", "-f", "--", "."], check=True, env=env)
    # A real committed checkout is needed by both tools, but is never pushed.
    subprocess.run(["git", "-C", str(target), "-c", "core.hooksPath=/dev/null", "-c", "user.name=Review snapshot",
                    "-c", "user.email=review@example.invalid", "-c", "commit.gpgsign=false",
                    "commit", "-qm", "Review snapshot"], check=True, env=env)
    return selected


def bark(title, message):
    key = os.getenv("BARK_KEY", "")
    if not key:
        return
    repo = os.getenv("GITHUB_REPOSITORY", "")
    run = os.getenv("GITHUB_RUN_ID", "")
    data = urllib.parse.urlencode({
        "title": title, "body": f"{repo}\n{message}", "group": "GitHub Actions",
        "url": f"https://github.com/{repo}/actions/runs/{run}", "ttl": "600",
        "level": "passive" if title.endswith(("started", "progress")) else "active",
    }).encode()
    try:
        request = urllib.request.Request("https://api.day.app/" + urllib.parse.quote(key, safe=""),
                                         data=data, method="POST")
        with urllib.request.urlopen(request, timeout=8) as response:
            if json.loads(response.read(4096)).get("code") != 200:
                raise ValueError("Bark rejected delivery")
    except Exception:
        print("Bark delivery not confirmed; review unaffected.", flush=True)


def safe_text(text, secrets):
    for secret in secrets:
        if secret:
            text = text.replace(secret, "[REDACTED]")
    return text


def run_command(command, cwd, env, log, *, deadline=4500, report=None, state=None,
                selected=0, notify=False, tool="Review"):
    """Drain output concurrently, keep an ordinary log, and stop bounded subprocess groups."""
    started = time.monotonic()
    secrets = [os.getenv("REVIEW_API_KEY", ""), os.getenv("BARK_KEY", "")]
    log.parent.mkdir(parents=True, exist_ok=True)
    with log.open("w", encoding="utf-8") as file:
        output_file = report.open("w", encoding="utf-8") if report else None
        try:
            proc = subprocess.Popen(command, cwd=cwd, env=env, start_new_session=True,
                                    stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                    text=True, errors="replace", bufsize=1)
            lock = threading.Lock()

            def drain(stream, target):
                for line in stream:
                    line = safe_text(line, secrets)
                    with lock:
                        target.write(line)
                        target.flush()
                        if target is file:
                            print(line, end="", flush=True)
                stream.close()

            readers = [threading.Thread(target=drain, args=(proc.stdout, output_file or file), daemon=True),
                       threading.Thread(target=drain, args=(proc.stderr, file), daemon=True)]
            for thread in readers:
                thread.start()
            tick = 0
            while proc.poll() is None:
                elapsed = int(time.monotonic() - started)
                if elapsed >= deadline:
                    os.killpg(proc.pid, signal.SIGTERM)
                    try:
                        proc.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        os.killpg(proc.pid, signal.SIGKILL)
                        proc.wait()
                    rc = 124
                    break
                if notify and elapsed >= (tick + 1) * 60:
                    tick += 1
                    if state and tool == "Code Review":
                        details = f"{len(list((state / 'logs').glob('multi-review_*.log')))} saved review batches"
                    elif state:
                        details = f"{len(list((state / 'passes').glob('*.json')))} saved review passes"
                    else:
                        details = "waiting for reviewer checkpoints"
                    details += f" · last console activity {max(0, int(time.time()-log.stat().st_mtime))}s ago"
                    body = f"{elapsed//60}m elapsed · {selected} eligible files · {details}"
                    print(f"{tool} progress: {body}", flush=True)
                    with (log.parent / "progress.jsonl").open("a", encoding="utf-8") as history:
                        history.write(json.dumps({"elapsed_seconds": elapsed, "message": body}) + "\n")
                    if tick % 2 == 0:
                        bark(f"{tool} progress", body)
                time.sleep(0.25)
            else:
                rc = proc.returncode if proc.returncode >= 0 else 128 - proc.returncode
            for thread in readers:
                thread.join(timeout=10)
            return rc
        finally:
            if output_file:
                output_file.close()


def probe(base, key, model):
    # One tiny paid request only in live mode; don't retry billing/auth/model errors.
    body = json.dumps({"model": model, "messages": [{"role": "user", "content": "Reply OK."}],
                       "max_tokens": 64}).encode()
    request = urllib.request.Request(base + "/chat/completions", data=body,
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *args):
            return None
    try:
        with urllib.request.build_opener(NoRedirect()).open(request, timeout=45) as response:
            result = json.loads(response.read(2 * 1024 * 1024))
            if not isinstance(result.get("choices"), list) or not result["choices"]:
                raise ValueError("Gateway returned no completion choices")
    except urllib.error.HTTPError as exc:
        raise ValueError(f"Gateway preflight HTTP {exc.code}; check model, API key, credits or quota") from None
    except (OSError, ValueError, AttributeError):
        raise ValueError("Gateway preflight did not return a valid completion") from None


def guru_partial(state, reports):
    """Export only parsed findings, not raw prompts/replies or private state."""
    rows, batches = [], []
    for path in sorted((state / "logs").glob("multi-review_*.log")):
        item = read_json(path)
        if not item:
            continue
        parsed = item.get("parsed") or {}
        if not isinstance(parsed, dict):
            continue
        findings = parsed.get("findings", [])
        if isinstance(findings, list):
            rows.extend(x for x in findings if isinstance(x, dict))
        batches.append({"part": item.get("part"), "complete": item.get("complete") is True})
    if batches:
        write_json(reports / "recovered-findings.json", {
            "complete": False, "note": "Checkpoint findings; inspect coverage before interpreting.",
            "batches": batches, "findings": rows,
        })


def repolens_partial(source, reports):
    passes = []
    for path in sorted((source / ".repolens" / "passes").glob("*.json")):
        data = read_json(path)
        if isinstance(data.get("issues"), list):
            passes.append({"issues": data["issues"], "summary": data.get("summary", {})})
    if passes:
        write_json(reports / "recovered-findings.json", {
            "complete": False, "note": "Saved pass findings; not a complete audit.", "passes": passes,
        })


def guru_markdown(reports):
    result = read_json(reports / "review.json")
    recovered = read_json(reports / "recovered-findings.json")
    parsed = result.get("parsed")
    rows = (parsed.get("findings") if isinstance(parsed, dict) else None) or recovered.get("findings") or []
    if not result and not recovered:
        return
    lines = ["# Code Review", "", f"Complete: {result.get('complete') is True}", "", f"Findings: {len(rows)}"]
    for row in rows:
        if not isinstance(row, dict):
            continue
        lines.extend(["", f"## {row.get('severity', 'Unrated')} — {row.get('file', '?')}:{row.get('lines', '?')}",
                      str(row.get("description", "")), "", str(row.get("suggestion", ""))])
    (reports / "review.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def scrub_reports(reports):
    secrets = [os.getenv("REVIEW_API_KEY", ""), os.getenv("BARK_KEY", "")]
    for path in reports.rglob("*"):
        if path.is_file() and not path.is_symlink() and path.suffix in {".json", ".md", ".sarif", ".log", ".txt"}:
            text = path.read_text(encoding="utf-8", errors="replace")
            masked = safe_text(text, secrets)
            if masked != text:
                path.write_text(masked, encoding="utf-8")


def integer_input(name, default):
    """GitHub dispatch numbers may be serialized with a .0 suffix."""
    raw = os.getenv(name, str(default))
    if not re.fullmatch(r"[0-9]+(?:\.0+)?", raw):
        raise ValueError(f"{name} must be a whole number")
    return int(raw.split(".", 1)[0])


def continuation(result, rc, budget, completed_before):
    parts = result.get("parts", {})
    completed = len(parts.get("complete", [])) if isinstance(parts, dict) and isinstance(parts.get("complete"), list) else 0
    candidate = result.get("record_id", "")
    requests = result.get("requests", 0)
    if (rc == 2 and isinstance(candidate, str) and len(candidate) == 32
            and all(c in "0123456789abcdef" for c in candidate)
            and isinstance(requests, int) and requests >= budget and completed > completed_before):
        return candidate, completed
    return None, completed_before


def main():
    tool = os.environ["REVIEW_TOOL"]
    root = Path(os.environ["GITHUB_WORKSPACE"]).resolve()
    reports = Path(os.environ["REVIEW_REPORT_DIR"])
    work = Path(os.environ["RUNNER_TEMP"]) / f"codebase-{tool}-{os.getenv('GITHUB_RUN_ID', 'local')}-{os.getenv('GITHUB_RUN_ATTEMPT', '1')}"
    preview = os.getenv("REVIEW_PREVIEW", "true") == "true"
    provider = os.getenv("REVIEW_PROVIDER", "openrouter")
    model = os.getenv("REVIEW_MODEL", "").strip()
    key = os.getenv("REVIEW_API_KEY", "")
    folder = os.getenv("REVIEW_FOLDER", ".") or "."
    label = "RepoLens" if tool == "repolens" else "Code Review"
    rc = 1
    status = {"tool": label, "mode": "preview" if preview else "live",
              "status": "failed", "commit": os.getenv("GITHUB_SHA", "")}
    reports.mkdir(parents=True, exist_ok=True)
    state = work / "state"
    source = work / "source"
    try:
        if tool not in {"repolens", "guru"} or provider not in BASE_URLS:
            raise ValueError("Invalid tool or provider")
        if not preview and (not model or not key.strip()):
            raise ValueError("Live review needs a model ID and the selected provider's API key")
        if not preview and (len(model) > 200 or any(c.isspace() for c in model)):
            raise ValueError("Model must be a single gateway model ID")
        selected = snapshot(root, source, folder)
        status["snapshot_files"] = len(selected)
        write_json(reports / "selection.json", {"files": selected, "count": len(selected),
                                                "commit": subprocess.check_output(
                                                    ["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()})
        print(f"{label}: {len(selected)} eligible tracked files in snapshot.", flush=True)
        bark(f"{label} started", f"{status['mode']} · {len(selected)} eligible files")
        env = env_without_keys()
        env["PYTHONUNBUFFERED"] = "1"
        home = work / "home"
        home.mkdir(exist_ok=True)
        env["HOME"] = str(home)
        env["XDG_CONFIG_HOME"] = str(work / "config")
        env["XDG_CACHE_HOME"] = str(work / "cache")
        if tool == "repolens":
            venv = work / "venv"
            subprocess.run([sys.executable, "-m", "venv", str(venv)], check=True, env=env)
            if run_command([str(venv / "bin/pip"), "install", "--disable-pip-version-check",
                            "--constraint", str(Path(__file__).with_name("repolens-constraints.txt")),
                            f"repolens-audit=={REPOLENS_VERSION}"], work, env,
                           reports / "install.log", deadline=300):
                raise ValueError("RepoLens installation failed")
            cli = str(venv / "bin/repolens")
            init = [cli, "init", "--provider", "none", "--force"]
            if not preview:
                init = [cli, "init", "--provider", "openai_compatible", "--model", model,
                        "--base-url", BASE_URLS[provider], "--force"]
            if run_command(init, work, env, reports / "init.log", deadline=60):
                raise ValueError("RepoLens initialization failed")
            args = [cli, "review", "--path", str(source), "--format", "both", "--full",
                    "--full-audit", "--deep", "--scanners", ("auto" if os.getenv("REVIEW_SCANNERS", "true") == "true" else "off"), "--no-fallback", "--verbose",
                    "--timeout", "180", "--heartbeat", "15", "--sarif"]
            rc = run_command(args + ["--out", str(reports / "preview"), "--dry-run"],
                             work, env, reports / "preview.log", deadline=120)
            if rc:
                raise ValueError("RepoLens offline preview failed")
            if not preview:
                probe(BASE_URLS[provider], key, model)
                env["REPOLENS_API_KEY"] = key
                rc = run_command(args + ["--out", str(reports / "review")], work, env,
                                 reports / "review.log", deadline=4500, selected=len(selected),
                                 state=source / ".repolens", notify=True, tool=label)
                reports_found = [read_json(p) for p in (reports / "review").glob("gate_review_report_*.json") if not p.name.endswith(".sarif.json")]
                if rc == 0 and (not reports_found or any(x.get("auditIncomplete") or not x.get("llmCompleted") or x.get("llmSkipped") for x in reports_found)):
                    rc = 2
        else:
            upstream = work / "guru"
            if run_command(["git", "init", "-q", str(upstream)], work, env,
                           reports / "install.log", deadline=30):
                raise ValueError("Code Review setup failed")
            if run_command(["git", "-C", str(upstream), "fetch", "--depth=1",
                            "https://github.com/guru431/code-review.git", GURU_SHA],
                           work, env, reports / "fetch.log", deadline=180):
                raise ValueError("Code Review fetch failed")
            subprocess.run(["git", "-C", str(upstream), "checkout", "--detach", "FETCH_HEAD"],
                           check=True, env=env)
            if subprocess.check_output(["git", "-C", str(upstream), "rev-parse", "HEAD"],
                                       env=env, text=True).strip() != GURU_SHA:
                raise ValueError("Unexpected Code Review revision")
            budget = integer_input("REVIEW_MAX_REQUESTS", 80)
            segments = integer_input("REVIEW_SEGMENTS", 2)
            if not 1 <= budget <= 80 or not 1 <= segments <= 4:
                raise ValueError("Guru request budget must be 1-80 and segments 1-4")
            args = [sys.executable, str(upstream / "review.py"), "--home", str(state),
                    "--lang", "en", "--model-lang", "en", "review", str(source),
                    "--format", "json", "--part-size", "24000", "--max-requests", str(budget),
                    "--on-empty", "fail", "--incomplete", "fail"]
            rc = run_command(args + ["--dry-run"], work, env, reports / "preview.log",
                             deadline=120, report=reports / "preview.json")
            if rc:
                raise ValueError("Code Review offline preview failed")
            plan = read_json(reports / "preview.json")
            if not plan.get("files"):
                raise ValueError("Code Review selected no files")
            status["planned_requests"] = plan.get("initial_requests")
            status["max_requests_per_segment"] = budget
            status["max_segments"] = segments
            if not preview and isinstance(status["planned_requests"], int) and status["planned_requests"] > budget * segments:
                raise ValueError("Guru plan exceeds the total segment budget; increase segments or narrow the folder")
            status["reviewer_files"] = len(plan["files"])
            print(f"Code Review: {status['reviewer_files']} reviewer files; {status['planned_requests']} initial requests.", flush=True)
            if not preview:
                probe(BASE_URLS[provider], key, model)
                env.update(CODE_REVIEW_BASE_URL=BASE_URLS[provider],
                           CODE_REVIEW_MODEL=model, CODE_REVIEW_API_KEY=key)
                started = time.monotonic()
                resume_id = None
                completed_before = 0
                for segment in range(1, segments + 1):
                    remaining = int(4500 - (time.monotonic() - started))
                    if remaining < 30:
                        rc = 124
                        break
                    command = args + (["--resume", resume_id] if resume_id else [])
                    output = reports / f"segment-{segment}.json"
                    rc = run_command(command, work, env, reports / f"segment-{segment}.log",
                                     report=output, state=state, deadline=remaining,
                                     selected=status["reviewer_files"], notify=True, tool=label)
                    result = read_json(output)
                    if result:
                        write_json(reports / "review.json", result)
                    status["segments_used"] = segment
                    if result.get("complete") is True and rc == 0:
                        break
                    rc = rc or 2
                    resume_id, completed_before = continuation(result, rc, budget, completed_before)
                    if not resume_id:
                        break
                    print(f"Guru checkpoint: {completed_before} complete parts; continuing within segment budget.", flush=True)
        status["status"] = "preview" if preview and rc == 0 else "finished" if rc == 0 else "incomplete"
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        status["error"] = safe_text(str(exc), [key, os.getenv("BARK_KEY", "")])
        print(f"{label}: {status['error']}", flush=True)
        rc = rc or 1
    finally:
        if not preview:
            if tool == "guru":
                if rc or not read_json(reports / "review.json").get("complete"):
                    guru_partial(state, reports)
                guru_markdown(reports)
            elif rc:
                repolens_partial(source, reports)
        status["exit_code"] = rc
        write_json(reports / "status.json", status)
        scrub_reports(reports)
    return rc


def final():
    reports = Path(os.environ["REVIEW_REPORT_DIR"])
    status = read_json(reports / "status.json")
    label = "RepoLens" if os.getenv("REVIEW_TOOL") == "repolens" else "Code Review"
    uploaded = os.getenv("UPLOAD_OUTCOME") == "success"
    result = status.get("status", "setup failed")
    summary = f"{result} · report artifact {'uploaded' if uploaded else 'not confirmed'}"
    print(f"{label}: {summary}", flush=True)
    summary_path = os.getenv("GITHUB_STEP_SUMMARY")
    if summary_path:
        with open(summary_path, "a", encoding="utf-8") as file:
            file.write(f"## {label}\n\n{summary}\n\n")
            if "snapshot_files" in status:
                file.write(f"Eligible tracked files: {status['snapshot_files']}\n\n")
            if "planned_requests" in status:
                file.write(f"Planned model requests: {status['planned_requests']}\n\n")
    bark(f"{label} result", summary)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "final":
        final()
    else:
        sys.exit(main())
