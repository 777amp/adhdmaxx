#!/usr/bin/env python3
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = ROOT / ".agent" / "artifacts"
TEMPLATE = ROOT / "tools/agent/templates/apply.mjs"

parser = argparse.ArgumentParser()
parser.add_argument("--base", default="HEAD")
parser.add_argument("--dry-run", action="store_true")
parser.add_argument("--output", type=Path)
args = parser.parse_args()

def abort(message):
    raise SystemExit(f"ERROR: {message}")

def git(*arguments):
    return subprocess.check_output(
        ["git", "-C", str(ROOT), *arguments]
    )

def paths(data):
    return [
        item.decode("utf-8")
        for item in data.split(b"\0")
        if item
    ]

def digest(data):
    return hashlib.sha256(data).hexdigest()

def safe_path(name):
    path = PurePosixPath(name)
    if (
        path.is_absolute()
        or ".." in path.parts
        or "\\" in name
        or ".git" in path.parts
    ):
        abort(f"Unsafe path: {name}")

    blocked = {
        "node_modules", ".agent", ".expo",
        "__MACOSX", "__pycache__", ".DS_Store",
        ".env", "credentials.json"
    }

    if (
        any(part in blocked for part in path.parts)
        or path.name.startswith(".env.")
        or path.suffix.lower() in {
            ".pem", ".p12", ".key", ".ipa", ".zip"
        }
    ):
        abort(f"Excluded or sensitive path: {name}")

    return ROOT / name

def base_content(name):
    result = subprocess.run(
        ["git", "-C", str(ROOT),
         "show", f"{base}:{name}"],
        capture_output=True
    )
    return (
        result.stdout
        if result.returncode == 0
        else None
    )

base = git(
    "rev-parse", "--verify", args.base + "^{commit}"
).decode().strip()

version = json.loads(
    (ROOT / "package.json").read_text()
)["version"]

if not re.fullmatch(r"\d+\.\d+\.\d+", version):
    abort("Unsupported package version")

old_package = base_content("package.json")
if old_package is None:
    abort("Base package.json missing")

old_version = json.loads(old_package)["version"]

if tuple(map(int, version.split("."))) <= tuple(
    map(int, old_version.split("."))
):
    abort("Patch requires a version bump")

changed = set(paths(git(
    "diff", "--no-renames", "--name-only",
    "-z", base, "--"
)))

changed.update(paths(git(
    "ls-files", "--others",
    "--exclude-standard", "-z"
)))

if not changed:
    abort("No changes detected")

manifest = {
    "version": version,
    "base": base,
    "baseVersion": old_version,
    "files": []
}

payload = {}

for name in sorted(changed):
    path = safe_path(name)
    before = base_content(name)

    if path.is_symlink():
        abort(f"Symlink unsupported: {name}")

    if not path.resolve().is_relative_to(ROOT):
        abort(f"Path escapes repository: {name}")

    if path.exists():
        if not path.is_file():
            abort(f"Not a regular file: {name}")

        after = path.read_bytes()

        if before == after:
            continue

        payload[name] = after

        entry = {
            "path": name,
            "operation": "write",
            "before": digest(before)
                if before is not None else None,
            "after": digest(after)
        }
    else:
        if before is None:
            continue

        entry = {
            "path": name,
            "operation": "delete",
            "before": digest(before),
            "after": None
        }

    manifest["files"].append(entry)
    print(f'{entry["operation"].upper()} {name}')

if not manifest["files"]:
    abort("No effective changes")

if not TEMPLATE.is_file():
    abort("Installer template missing")

filename = f"adhdmaxx-{version}-patch.zip"

output = (
    args.output.resolve()
    if args.output
    else ARTIFACTS / filename
)

if output.name != filename:
    abort(f"Output must be named {filename}")

if args.dry_run:
    print(f"DRY RUN: {len(manifest['files'])} changes")
    raise SystemExit(0)

output.parent.mkdir(parents=True, exist_ok=True)

installer = TEMPLATE.read_bytes()

with tempfile.TemporaryDirectory() as temp:
    candidate = Path(temp) / filename

    with zipfile.ZipFile(
        candidate, "w",
        compression=zipfile.ZIP_DEFLATED,
        compresslevel=6
    ) as archive:
        archive.writestr("apply.mjs", installer)
        archive.writestr(
            "manifest.json",
            json.dumps(manifest, indent=2)
        )
        archive.writestr("files/", b"")

        for name, content in payload.items():
            archive.writestr(
                f"files/{name}", content
            )

    with zipfile.ZipFile(candidate) as archive:
        if archive.testzip() is not None:
            abort("ZIP integrity check failed")

        expected = {
            "apply.mjs", "manifest.json", "files/"
        }
        expected.update(
            f"files/{name}" for name in payload
        )

        if set(archive.namelist()) != expected:
            abort("Unexpected ZIP layout")

        for name, content in payload.items():
            if digest(
                archive.read(f"files/{name}")
            ) != digest(content):
                abort(f"Payload mismatch: {name}")

    output.write_bytes(candidate.read_bytes())

print(f"\nPATCH: {output}")
print(f"BASE: {base[:12]}")
print(f"FILES: {len(manifest['files'])}")
print(f"SIZE: {output.stat().st_size:,} bytes")
print(f"SHA256: {digest(output.read_bytes())}")
print("PASS: ZIP layout and payload integrity")

print("\nAPPLY COMMAND:")
print(
    "git pull --ff-only origin main"
    f" && patch={filename}"
    ' && stage=$(mktemp -d)'
    ' && unzip -o "$patch" -d "$stage"'
    ' && node "$stage/apply.mjs"'
    ' && rm -rf -- "$stage"'
    ' && npm test && npm run typecheck'
    ' && rm -- "$patch"'
    ' && giddy -y && git push origin main'
)