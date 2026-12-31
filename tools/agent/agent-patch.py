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
parser.add_argument(
    "--base", action="append",
    help="revision the patch must apply over; repeat for several (default HEAD)"
)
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
        ".env", ".npmrc", "credentials.json"
    }

    if (
        any(part in blocked for part in path.parts)
        or path.name.startswith(".env.")
        or path.suffix.lower() in {
            ".pem", ".p12", ".key", ".ipa", ".zip"
        }
        # The one tracked archive: the claude.ai skill, kept as a zip on purpose.
        and name != "skills/adhdmaxx-miniapp.zip"
    ):
        abort(f"Excluded or sensitive path: {name}")

    return ROOT / name

def base_mode(base, name):
    listing = git("--literal-pathspecs", "ls-tree", base, "--", name)
    return listing.split()[0].decode() if listing else None

def base_content(base, name):
    result = subprocess.run(
        ["git", "-C", str(ROOT),
         "cat-file", "blob", f"{base}:{name}"],
        capture_output=True
    )
    return (
        result.stdout
        if result.returncode == 0
        else None
    )

bases = []
for revision in args.base or ["HEAD"]:
    try:
        bases.append(git(
            "rev-parse", "--verify", revision + "^{commit}"
        ).decode().strip())
    except subprocess.CalledProcessError:
        abort(f"Unknown base revision: {revision}")

# False on filesystems that cannot record the executable bit.
track_modes = subprocess.run(
    ["git", "-C", str(ROOT), "config", "--bool", "core.filemode"],
    capture_output=True, text=True
).stdout.strip() != "false"

version = json.loads(
    (ROOT / "package.json").read_text()
)["version"]

if not re.fullmatch(r"\d+\.\d+\.\d+", version):
    abort("Unsupported package version")

def numbers(value):
    return tuple(map(int, value.split(".")))

old_versions = []
for base in bases:
    old_package = base_content(base, "package.json")
    if old_package is None:
        abort("Base package.json missing")
    old_versions.append(json.loads(old_package)["version"])
    if numbers(version) <= numbers(old_versions[-1]):
        abort("Patch requires a version bump")

# Refuse to package files that disagree about the version.
for name, read in (
    ("app.json", lambda t: json.loads(t)["expo"]["version"]),
    ("package-lock.json", lambda t: json.loads(t)["version"]),
    ("src/testing.ts", lambda t: (re.findall(
        r"\bRELEASE(?:\s*:\s*string)?\s*=\s*[\"']([^\"']+)", t
    ) or [version])[0]),
):
    if (ROOT / name).is_file():
        other = read((ROOT / name).read_text(encoding="utf-8"))
        if other != version:
            abort(f"{name} says {other}, package.json says {version}")

changed = set()
for base in bases:
    changed.update(paths(git(
        "diff", "--no-renames", "--name-only", "-z", base, "--"
    )))

# The tools' own logs and artifacts are never part of a patch.
changed.update(
    name for name in paths(git(
        "ls-files", "--others",
        "--exclude-standard", "-z"
    ))
    if not name.startswith(".agent/")
)

if not changed:
    abort("No changes detected")

manifest = {
    "version": version,
    "base": bases[0],
    "baseVersion": old_versions[0],
    "baseVersions": list(dict.fromkeys(old_versions)),
    "files": []
}

payload = {}

for name in sorted(changed):
    path = safe_path(name)

    if path.is_symlink():
        abort(f"Symlink unsupported: {name}")

    if not path.resolve().is_relative_to(ROOT):
        abort(f"Path escapes repository: {name}")

    befores = [base_content(base, name) for base in bases]
    modes = [base_mode(base, name) for base in bases]
    replaced_by_directory = path.is_dir() and any(
        m in ("100644", "100755") for m in modes
    )
    hashes = list(dict.fromkeys(
        None if b is None else digest(b) for b in befores
    ))

    if path.exists() and not replaced_by_directory:
        if not path.is_file():
            abort(f"Not a regular file: {name}")

        after = path.read_bytes()
        mode = None
        if track_modes:
            mode = "755" if path.stat().st_mode & 0o100 else "644"
        old = [{"100755": "755", "100644": "644"}.get(m, "644") for m in modes]

        if all(b == after for b in befores) and (
            mode is None or all(m == mode for m in old)
        ):
            continue

        payload[name] = after
        entry = {
            "path": name,
            "operation": "write",
            "before": hashes,
            "after": digest(after)
        }
        if mode and any(m != mode for m in old):
            entry["mode"] = mode
    else:
        if all(b is None for b in befores):
            continue

        entry = {
            "path": name,
            "operation": "delete",
            "before": hashes,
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
print("BASE: " + ", ".join(b[:12] for b in bases))
print(f"FILES: {len(manifest['files'])}")
print(f"SIZE: {output.stat().st_size:,} bytes")
print(f"SHA256: {digest(output.read_bytes())}")
print("PASS: ZIP layout and payload integrity")

# AGENTS.md owns the release command; the built-in text is only a fallback.
command = (
    "git pull --ff-only origin main"
    " && patch=adhdmaxx-X.Y.Z-patch.zip"
    ' && stage=$(mktemp -d)'
    ' && unzip -o "$patch" -d "$stage"'
    ' && node "$stage/apply.mjs"'
    ' && rm -rf -- "$stage"'
    ' && npm test && npm run typecheck'
    ' && rm -- "$patch"'
    ' && giddy -y && git push origin main'
)
agents = ROOT / "AGENTS.md"
if agents.is_file():
    for line in agents.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("git pull --ff-only"):
            command = line.strip()
            break

print("\nAPPLY COMMAND:")
print(command.replace("X.Y.Z", version))
