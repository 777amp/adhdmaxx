#!/usr/bin/env python3
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def git(*args):
    return subprocess.check_output(
        ["git", "-C", str(ROOT), *args],
        text=True
    ).strip()

def read(path, limit=4000):
    file = ROOT / path
    if not file.is_file():
        return "[missing]"
    content = file.read_text(encoding="utf-8")
    if len(content) > limit:
        return content[:limit] + "\n[truncated]"
    return content

if not (ROOT / "package.json").is_file():
    raise SystemExit("ERROR: package.json not found")

package = json.loads(read("package.json", 100000))

print("=== SESSION ===")
print("Version:", package["version"])
print("Branch:", git("branch", "--show-current"))
print("Commit:", git("rev-parse", "--short", "HEAD"))

print("\n=== WORKTREE ===")
status = git("status", "--short").splitlines()
print("\n".join(status[:20]) or "Clean")
if len(status) > 20:
    print(f"[{len(status) - 20} more]")

print("\n=== CURRENT PLAN ===")
print(read("PLAN.md"))

print("\n=== RECENT STATUS ===")
print(read("docs/STATUS.md", 2500))

for name, find in (
    ("app.json", lambda t: json.loads(t)["expo"]["version"]),
    ("package-lock.json", lambda t: json.loads(t)["version"]),
):
    if (ROOT / name).is_file():
        other = find((ROOT / name).read_text(encoding="utf-8"))
        if other != package["version"]:
            print(f"\nWARNING: {name} is {other}, package.json is {package['version']}")

counts = []
for file in sorted(
    (ROOT / "docs/Roadmaps").glob("*.md"),
    key=lambda f: [int(x) if x.isdigit() else x
                   for x in re.split(r"(\d+)", f.name)]
):
    lines = [line.lstrip() for line in
             file.read_text(encoding="utf-8").splitlines()]
    todo = sum(line.startswith("- [ ]") for line in lines)
    partial = sum(line.startswith("- [~]") for line in lines)
    if todo or partial:
        counts.append(
            f"{file.relative_to(ROOT).as_posix()}: "
            f"{todo} open, {partial} partial"
        )
if counts:
    print("\n=== OPEN ROADMAP ITEMS ===")
    print("\n".join(counts))

print("\n=== AVAILABLE CHECKS ===")
for name in package.get("scripts", {}):
    if any(k in name for k in (
        "test", "check", "lint", "format", "sdk"
    )):
        print(f"npm run {name}")