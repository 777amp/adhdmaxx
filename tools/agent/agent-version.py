#!/usr/bin/env python3
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

parser = argparse.ArgumentParser()
group = parser.add_mutually_exclusive_group(required=True)
group.add_argument("--fix", action="store_true")
group.add_argument("--feature", action="store_true")
group.add_argument("--set", dest="version")
parser.add_argument("--dry-run", action="store_true")
args = parser.parse_args()

def abort(message):
    raise SystemExit(f"ERROR: {message}")

def read(path):
    return (ROOT / path).read_text(encoding="utf-8")

def version_tuple(value):
    if not re.fullmatch(r"\d+\.\d+\.\d+", value):
        abort(f"Unsupported version: {value}")
    return tuple(map(int, value.split(".")))

package = json.loads(read("package.json"))
old = package["version"]
major, minor, patch = version_tuple(old)

if args.fix:
    new = f"{major}.{minor}.{patch + 1}"
elif args.feature:
    new = f"{major}.{minor + 1}.0"
else:
    new = args.version

if version_tuple(new) <= version_tuple(old):
    abort("New version must exceed current version")

updates = {}

def update_json(path, count):
    original = read(path)
    pattern = re.compile(
        r'("version"\s*:\s*")'
        + re.escape(old)
        + r'(")'
    )
    matches = list(pattern.finditer(original))

    if len(matches) < count:
        abort(f"{path}: expected version fields missing")

    updated = pattern.sub(
        lambda m: m.group(1) + new + m.group(2),
        original,
        count=count
    )

    updates[path] = updated
    return json.loads(updated)

app = json.loads(read("app.json"))
lock = json.loads(read("package-lock.json"))

if app.get("expo", {}).get("version") != old:
    abort("app.json version mismatch")

if lock.get("version") != old:
    abort("package-lock.json version mismatch")

if lock.get("packages", {}).get("", {}).get("version") != old:
    abort("Lockfile root package version mismatch")

if update_json("package.json", 1)["version"] != new:
    abort("package.json update failed")
updated_app = update_json("app.json", 1)
updated_lock = update_json("package-lock.json", 2)

if updated_app["expo"]["version"] != new:
    abort("Expo version update failed")

if (
    updated_lock["version"] != new
    or updated_lock["packages"][""]["version"] != new
):
    abort("Lockfile update failed")

path = "src/testing.ts"
source = read(path)

pattern = re.compile(
    r'(\b(?:const|let)\s+RELEASE'
    r'(?:\s*:\s*string)?\s*=\s*["\'])'
    + re.escape(old)
    + r'(["\'])'
)

updated, count = pattern.subn(
    lambda m: m.group(1) + new + m.group(2),
    source
)

if count == 1:
    updates[path] = updated
elif len(re.findall(
    r'\b(?:const|let)\s+RELEASE(?:\s*:\s*string)?\s*=\s*["\']'
    + re.escape(new) + r'["\']', source
)) == 1:
    print(f"NOTE: RELEASE is already {new}")
else:
    abort("Expected exactly one matching RELEASE declaration")

print(f"VERSION: {old} -> {new}")

for path in updates:
    print(f"UPDATE {path}")

if args.dry_run:
    print("DRY RUN: no files changed")
else:
    for path, content in updates.items():
        (ROOT / path).write_text(
            content, encoding="utf-8"
        )
    print("PASS: versions synchronized")