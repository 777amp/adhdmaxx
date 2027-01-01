#!/usr/bin/env python3
"""PR validation: classify the change, run the affected checks, report. Standard library only."""
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tarfile
import time
import urllib.request
from urllib.parse import urlsplit
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

DOCS_ONLY, JS_ONLY, NATIVE = "documentation-only", "js-ts-only", "potential-native-rebuild"

# Documentation that tests or the SDK generator read. It is validated like code.
TESTED_DOCS = ("docs/SDK.md", "docs/ROADMAP.md", "docs/Roadmaps/", "docs/claude/", "tests/", "sdk/", "examples/")
TEXT_DOCS = (".md",)
OTHER_DOCS = (".txt", ".png", ".jpg", ".jpeg", ".gif", ".webp")
NATIVE_PREFIXES = ("modules/", "plugins/", "assets/", "ios/", "android/")
NATIVE_FILES = ("eas.json", "app.config.js", "app.config.ts", "codemagic.yaml", ".github/workflows/build-ios.yml")
SDK_PREFIXES = ("sdk/", "docs/claude/", "examples/")
SDK_FILES = ("docs/SDK.md", "src/core.ts", "src/reference.ts", "src/limits.ts", "tools/sdk.mts",
             "package.json", "package-lock.json")
LINTABLE = (".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts")
LINT_ALL = ("eslint.config.js", "package.json", "package-lock.json", "tsconfig.json")
ACTIONLINT_CONFIG = (".github/actionlint.yaml", ".github/actionlint.yml")

ACTIONLINT = "1.7.12"
ACTIONLINT_SHA256 = {
    "x86_64": ("amd64", "8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8"),
    "aarch64": ("arm64", "325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6"),
}


def report_dir():
    path = Path(os.environ.get("RUNNER_TEMP") or ROOT / ".agent") / "pr-report"
    path.mkdir(parents=True, exist_ok=True)
    return path


def safe(text):
    """PR-controlled file names go to logs and Markdown; keep only inert characters."""
    return re.sub(r"[^A-Za-z0-9._/+@()\[\] -]", "?", text)[:200]


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def changed_files():
    """Files the PR changes, from its merge commit (base is the first parent). None if unknown."""
    if os.environ.get("GITHUB_EVENT_NAME") != "pull_request":
        return None
    try:
        if len(git("rev-list", "--parents", "-n", "1", "HEAD").split()) != 3:
            return None
        data = git("diff", "--name-only", "--no-renames", "-z", "HEAD^1", "HEAD")
    except subprocess.CalledProcessError:
        return None
    return [p.decode("utf-8", "surrogateescape") for p in data.split(b"\0") if p]


def read_json(rev, path):
    try:
        return json.loads(git("show", f"{rev}:{path}"))
    except (subprocess.CalledProcessError, ValueError):
        return None


def native_part(path, data):
    """The part of a manifest that can change the IPA. Version bumps and dev tools cannot."""
    if path == "app.json":
        expo = dict(data.get("expo", {}))
        expo.pop("version", None)
        return {**data, "expo": expo}
    if path == "package.json":
        return {key: data.get(key) for key in ("dependencies", "overrides", "expo")}
    return {name: meta for name, meta in data.get("packages", {}).items() if name and not meta.get("dev")}


def manifest_is_native(path, base="HEAD^1", head="HEAD"):
    before, after = read_json(base, path), read_json(head, path)
    if before is None or after is None:
        return True
    return native_part(path, before) != native_part(path, after)


def is_documentation(path):
    if path.startswith(TESTED_DOCS):
        return False
    if path.endswith(TEXT_DOCS) or path.startswith(("References/", "analysis/")):
        return True
    return path.endswith(OTHER_DOCS) and not path.startswith(NATIVE_PREFIXES)


def is_native(path, manifest_check=manifest_is_native):
    if is_documentation(path):
        return False
    if path.startswith(NATIVE_PREFIXES) or path in NATIVE_FILES:
        return True
    if path in ("app.json", "package.json", "package-lock.json"):
        return manifest_check(path)
    return False


def classify(files, manifest_check=manifest_is_native):
    """files=None means change detection failed, so everything runs."""
    if files is None:
        return {"kind": NATIVE, "reason": "change list unavailable: running everything", "files": None,
                "native": [], "install": True, "sdk": True, "lint": "all", "workflows": "all"}
    native = [p for p in files if is_native(p, manifest_check)]
    code = [p for p in files if not is_documentation(p)]
    kind = NATIVE if native else JS_ONLY if code else DOCS_ONLY
    lint = "all" if any(p in LINT_ALL for p in files) else [p for p in files if p.endswith(LINTABLE)]
    return {
        "kind": kind,
        "reason": f"{len(files)} changed file(s)",
        "files": files,
        "native": native,
        "install": bool(code),
        "sdk": any(p.startswith(SDK_PREFIXES) or p in SDK_FILES for p in files),
        "lint": lint,
        "workflows": "all" if any(p in ACTIONLINT_CONFIG for p in files) else [
            p for p in files if p.startswith(".github/workflows/") and p.endswith((".yml", ".yaml"))
        ],
    }


def dependency_hash(lockfile):
    """Lockfile hash without the app version, which every release bumps."""
    data = json.loads(lockfile)
    data.pop("version", None)
    data.get("packages", {}).get("", {}).pop("version", None)
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()[:32]


def cmd_classify():
    plan = classify(changed_files())
    (report_dir() / "plan.json").write_text(json.dumps(plan))
    deps = dependency_hash((ROOT / "package-lock.json").read_text(encoding="utf-8"))
    lines = [f"install={str(plan['install']).lower()}", f"deps={deps}"]
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            out.write("\n".join(lines) + "\n")
    print(f"{plan['kind']}: {plan['reason']}")
    return 0


def run_logged(name, command):
    log = report_dir() / f"{name}.log"
    with log.open("w", encoding="utf-8", errors="replace") as out:
        code = subprocess.run(command, cwd=ROOT, stdout=out, stderr=subprocess.STDOUT, check=False).returncode
    text = log.read_text(encoding="utf-8", errors="replace")
    print(text[-8000:], flush=True)
    if code == 0:
        log.unlink()  # only failure logs are uploaded
    return code == 0


def check_host():
    ok = run_logged("host", [sys.executable, "tools/agent/agent-check.py", "test", "typecheck"])
    if not ok:
        for log in (ROOT / ".agent/logs").glob("*.log"):
            shutil.copy(log, report_dir() / f"agent-{log.name}")
    return ok


def check_sdk():
    if not run_logged("sdk-generate", ["npm", "run", "sdk"]):
        return False
    drift = git("status", "--porcelain", "--untracked-files=all", "--", "docs/claude").decode()
    if drift:
        (report_dir() / "sdk-drift.log").write_text(drift)
        print("Generated SDK files are stale. Run `npm run sdk` and commit the result:\n" + drift)
    return not drift


def valid_actionlint_url(url):
    parsed = urlsplit(url)
    return (parsed.scheme == "https" and parsed.netloc == "github.com"
            and parsed.path.startswith("/rhysd/actionlint/releases/download/")
            and not parsed.query and not parsed.fragment)


def check_workflows(targets):
    machine = platform.machine()
    if machine not in ACTIONLINT_SHA256:
        print(f"Unsupported actionlint runner architecture: {machine}")
        return False
    arch, digest = ACTIONLINT_SHA256[machine]
    archive = report_dir().parent / f"actionlint-{arch}.tar.gz"
    url = (f"https://github.com/rhysd/actionlint/releases/download/v{ACTIONLINT}/"
           f"actionlint_{ACTIONLINT}_linux_{arch}.tar.gz")
    if not valid_actionlint_url(url):
        print("Invalid actionlint download URL")
        return False
    with urllib.request.urlopen(url, timeout=60) as response:
        archive.write_bytes(response.read())
    if hashlib.sha256(archive.read_bytes()).hexdigest() != digest:
        print("actionlint checksum mismatch")
        return False
    binary = archive.parent / "actionlint"
    with tarfile.open(archive) as tar:
        try:
            member = tar.getmember("actionlint")
        except KeyError:
            print("actionlint executable missing from archive")
            return False
        if not member.isfile():
            print("actionlint archive member is not a regular file")
            return False
        with tar.extractfile(member) as executable:
            binary.write_bytes(executable.read())
    binary.chmod(0o755)
    # External linters are off so results do not depend on what the runner image ships.
    return run_logged("actionlint", [str(binary), "-no-color", "-shellcheck=", "-pyflakes=", *targets])


def planned_checks(plan):
    """(name, required, function or None, skip reason)"""
    code = plan["install"]
    files = plan["files"]
    none = "documentation-only change"
    if plan["lint"] == "all":
        lint = ["npx", "--no-install", "eslint", "."]
    else:
        present = [p for p in plan["lint"] if (ROOT / p).is_file()]
        lint = ["npx", "--no-install", "eslint", "--no-warn-ignored", "--", *present] if present else None
    workflows = plan["workflows"]
    if workflows == "all" or any(not (ROOT / p).is_file() for p in workflows):
        # No explicit targets asks actionlint to discover all remaining workflows.
        targets = []
    else:
        targets = workflows
    diagnostics = files is None or any(p.startswith("tools/ios-diagnostics/") for p in files)
    unittest = [sys.executable, "-m", "unittest", "discover", "-s"]
    return [
        ("Host tests and TypeScript", True, check_host if code else None, none),
        ("Agent tool tests", True,
         (lambda: run_logged("agent-tools", [*unittest, "tools/agent/tests"])) if code else None, none),
        ("CI script tests", True,
         (lambda: run_logged("ci-scripts", [*unittest, ".github/scripts"])) if code else None, none),
        ("ESLint (affected files)", True,
         (lambda: run_logged("eslint", lint)) if code and lint else None,
         none if not code else "no lintable files changed"),
        # After the tests: regenerating first would hide the drift they detect.
        ("SDK generated references", True, check_sdk if code and plan["sdk"] else None,
         none if not code else "SDK sources unchanged"),
        ("actionlint", True,
         (lambda: check_workflows(targets)) if workflows else None, "no workflow changes"),
        ("iOS diagnostics tool tests", False,
         (lambda: run_logged("ios-diagnostics", [*unittest, "tools/ios-diagnostics"]))
         if diagnostics else None, "diagnostics tool unchanged"),
    ]


def run_checks(checks):
    results = []
    for name, required, function, reason in checks:
        if function is None:
            results.append({"name": name, "status": "skipped", "detail": reason})
            continue
        print(f"\n=== {name} ===", flush=True)
        start = time.monotonic()
        try:
            ok = function()
        except (OSError, subprocess.SubprocessError, tarfile.TarError) as error:
            # Expected operational failures are failed checks, not successes.
            print(f"{type(error).__name__}: {error}")
            ok = False
        status = "passed" if ok else "failed" if required else "failed (non-blocking)"
        results.append({"name": name, "status": status, "detail": f"{time.monotonic() - start:.0f}s"})
    (report_dir() / "results.json").write_text(json.dumps(results))
    return 1 if any(r["status"] == "failed" for r in results) else 0


def cmd_check():
    return run_checks(planned_checks(json.loads((report_dir() / "plan.json").read_text())))


def load(name, default):
    path = report_dir() / name
    return json.loads(path.read_text()) if path.is_file() else default


def cmd_report():
    env = os.environ.get
    plan = load("plan.json", {"kind": "unknown", "reason": "classification did not finish", "native": []})
    results = load("results.json", [])
    if not plan.get("install", True):
        cache = "not needed"
    elif env("CACHE_HIT") == "true":
        cache = "exact hit"
    elif env("CACHE_MATCHED"):
        cache = "partial hit (older dependency set)"
    else:
        cache = "miss"
    started = env("STARTED", "")
    elapsed = f"{int(time.time()) - int(started)}s" if started.isdigit() else "unknown"
    npm = env("NPM_SECONDS", "")
    lines = [
        "## PR validation",
        f"- Change class: **{plan['kind']}** ({plan['reason']})",
        f"- Runner: {env('RUNNER_LABEL', 'local')} ({env('RUNNER_ARCH', platform.machine())}, {os.cpu_count()} CPU reported)",
        f"- Duration since first step: {elapsed}",
        f"- npm download cache: {cache}; npm ci: {npm + 's' if npm else 'not run'}",
    ]
    if plan["native"]:
        lines.append("- May need a new IPA because of: " +
                     ", ".join(f"`{safe(p)}`" for p in plan["native"][:10]) +
                     ". No build was started.")
    lines += ["", "| Check | Result | Time or skip reason |", "| --- | --- | --- |"]
    lines += [f"| {r['name']} | {r['status']} | {r['detail']} |" for r in results]
    if not results:
        lines.append("| All checks | **not run** | an earlier step failed |")
    text = "\n".join(lines) + "\n"
    (report_dir() / "report.md").write_text(text)
    if env("GITHUB_STEP_SUMMARY"):
        with open(env("GITHUB_STEP_SUMMARY"), "a") as out:
            out.write(text)
    print(text)
    return 0


if __name__ == "__main__":
    commands = {"classify": cmd_classify, "check": cmd_check, "report": cmd_report}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit("usage: pr-validate.py classify|check|report")
    sys.exit(commands[sys.argv[1]]())
