#!/usr/bin/env python3
import json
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

package = json.loads(read("package.json", 100000))

print("=== SESSION ===")
print("Version:", package["version"])
print("Branch:", git("branch", "--show-current"))
print("Commit:", git("rev-parse", "--short", "HEAD"))

print("\n=== WORKTREE ===")
print(git("status", "--short") or "Clean")

print("\n=== CURRENT PLAN ===")
print(read("PLAN.md"))

print("\n=== RECENT STATUS ===")
print(read("docs/STATUS.md", 2500))

print("\n=== AVAILABLE CHECKS ===")
for name in package.get("scripts", {}):
    if any(k in name for k in (
        "test", "check", "lint", "format"
    )):
        print(f"npm run {name}")