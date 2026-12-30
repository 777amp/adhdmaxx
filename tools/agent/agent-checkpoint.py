#!/usr/bin/env python3
import argparse
import json
import re
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATE = ROOT / ".agent"
LEDGER = STATE / "checkpoints.json"

parser = argparse.ArgumentParser()
commands = parser.add_subparsers(
    dest="command", required=True
)

commands.add_parser("list")
commands.add_parser("report")

show = commands.add_parser("show")
show.add_argument("checkpoint")

update = commands.add_parser("update")
update.add_argument("checkpoint")
update.add_argument("--status", required=True, choices=[
    "pending", "in-progress", "implemented",
    "partial", "blocked", "complete"
])
update.add_argument("--summary", required=True)
update.add_argument("--evidence", action="append", default=[])
update.add_argument("--blocker", action="append", default=[])
update.add_argument("--device-required", action="store_true")
update.add_argument("--device-confirmed")
update.add_argument("--validation", choices=[
    "passed", "failed", "deferred", "not-run"
], default="not-run")
update.add_argument("--next", default="")

args = parser.parse_args()

if args.command == "update":
    args.evidence = [e for e in args.evidence if e.strip()]
    if not (args.device_confirmed or "").strip():
        args.device_confirmed = None

def abort(message):
    raise SystemExit(f"ERROR: {message}")

def git(*arguments):
    return subprocess.check_output(
        ["git", "-C", str(ROOT), *arguments],
        text=True
    ).strip()

def load():
    if not LEDGER.exists():
        return {}

    data = json.loads(
        LEDGER.read_text(encoding="utf-8")
    )

    if not isinstance(data, dict):
        abort("Invalid checkpoint ledger")

    return data

def save(data):
    STATE.mkdir(parents=True, exist_ok=True)

    temporary = LEDGER.with_suffix(".tmp")
    temporary.write_text(
        json.dumps(data, indent=2) + "\n",
        encoding="utf-8"
    )
    temporary.replace(LEDGER)

def known_checkpoint(checkpoint):
    pattern = re.compile(
        r"(?<![\w-])"
        + re.escape(checkpoint)
        + r"(?![\w-])",
        re.IGNORECASE
    )

    for file in (
        ROOT / "PLAN.md",
        ROOT / "docs/ROADMAP.md",
        ROOT / "docs/STATUS.md",
        *sorted((ROOT / "docs/Roadmaps").glob("*.md"))
    ):
        if file.is_file() and pattern.search(
            file.read_text(encoding="utf-8")
        ):
            return True

    return False

def changed_files():
    tracked = git(
        "diff", "--name-only", "HEAD", "--"
    ).splitlines()

    untracked = git(
        "ls-files", "--others", "--exclude-standard"
    ).splitlines()

    return sorted(set(tracked + untracked))

def render(checkpoint, item):
    lines = [
        f"### {checkpoint} — {item['status']}",
        f"- Summary: {item['summary']}",
        f"- Validation: {item['validation']}",
        f"- Updated: {item['updated']}"
    ]

    for evidence in item.get("evidence", []):
        lines.append(f"- Evidence: {evidence}")

    if item.get("device_required"):
        confirmation = item.get("device_confirmed")
        lines.append(
            "- Device: "
            + (confirmation or "Pending confirmation")
        )

    for blocker in item.get("blockers", []):
        lines.append(f"- Blocker: {blocker}")

    if item.get("next"):
        lines.append(f"- Next: {item['next']}")

    return "\n".join(lines)

data = load()

if args.command == "list":
    if not data:
        print("No recorded checkpoints")

    for checkpoint, item in sorted(data.items()):
        print(
            f"{checkpoint}: {item['status']} "
            f"| validation={item['validation']}"
        )

elif args.command == "show":
    checkpoint = args.checkpoint.upper()

    if checkpoint not in data:
        abort("Checkpoint not recorded")

    print(render(checkpoint, data[checkpoint]))

    print("\nWorktree files at update:")
    for name in data[checkpoint].get("files", []):
        print(name)

elif args.command == "report":
    print("# Checkpoint Report\n")

    for checkpoint, item in sorted(data.items()):
        print(render(checkpoint, item))
        print()

elif args.command == "update":
    checkpoint = args.checkpoint.upper()

    if not re.fullmatch(
        r"[A-Z][A-Z0-9_-]{0,30}", checkpoint
    ):
        abort("Invalid checkpoint ID")

    if not known_checkpoint(checkpoint):
        abort("Checkpoint not found in canonical documents")

    previous = data.get(checkpoint, {})

    device_required = (
        args.device_required
        or previous.get("device_required", False)
        or bool(args.device_confirmed)
    )

    # A confirmation covers only the update it was given with.
    device_confirmed = args.device_confirmed

    if args.status == "complete":
        if args.validation != "passed":
            abort("Completion requires passed validation")

        if not args.evidence:
            abort("Completion requires explicit evidence")

        if args.blocker:
            abort("Completion cannot contain blockers")

        if device_required and not device_confirmed:
            abort("Physical-device confirmation required")

    if args.status == "blocked" and not args.blocker:
        abort("Blocked status requires a blocker")

    history = previous.get("history", [])

    if previous:
        history.append({
            "status": previous["status"],
            "summary": previous["summary"],
            "validation": previous["validation"],
            "updated": previous["updated"]
        })

    item = {
        "status": args.status,
        "summary": args.summary,
        "validation": args.validation,
        "evidence": args.evidence,
        "blockers": args.blocker,
        "device_required": device_required,
        "device_confirmed": device_confirmed,
        "next": args.next,
        "commit": git("rev-parse", "HEAD"),
        "files": changed_files(),
        "updated": datetime.now(
            timezone.utc
        ).isoformat(timespec="seconds"),
        "history": history
    }

    data[checkpoint] = item
    save(data)

    print(render(checkpoint, item))
    print("\nPASS: checkpoint ledger updated")