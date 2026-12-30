#!/usr/bin/env python3
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LOGS = ROOT / ".agent" / "logs"

parser = argparse.ArgumentParser()
parser.add_argument(
    "checks",
    nargs="*",
    metavar="CHECK",
    help="test, typecheck, check or lint (default: test typecheck)",
)
parser.add_argument("--max-errors", type=int, default=20)
args = parser.parse_args()

if args.max_errors < 1:
    parser.error("--max-errors must be at least 1")

args.checks = args.checks or ["test", "typecheck"]
allowed = {"test", "typecheck", "check", "lint"}
for check in args.checks:
    if check not in allowed:
        parser.error(
            f"invalid check: {check!r}; "
            "choose test, typecheck, check or lint"
        )
args.checks = list(dict.fromkeys(args.checks))

package = ROOT / "package.json"
if package.is_file() and not (ROOT / "node_modules").is_dir():
    data = json.loads(package.read_text(encoding="utf-8"))
    if data.get("dependencies") or data.get("devDependencies"):
        sys.exit("ERROR: node_modules missing; run npm ci first")

LOGS.mkdir(parents=True, exist_ok=True)

ANSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
ERROR = re.compile(
    r"^\s*not ok\b|error|fail|exception|TS\d{4}|\u2716",
    re.IGNORECASE
)
SUMMARY = re.compile(
    r"tests?|passed|failed|duration|suites?",
    re.IGNORECASE
)

failed = []
NOISE = re.compile(r"^\s*(ok \d+|# fail 0\b)")

for check in args.checks:
    log = LOGS / f"{check}.log"

    print(f"\n=== {check.upper()} ===", flush=True)

    with log.open("w", encoding="utf-8") as output:
        try:
            result = subprocess.run(
                ["npm", "run", check],
                cwd=ROOT,
                stdout=output,
                stderr=subprocess.STDOUT,
                text=True
            )
        except FileNotFoundError:
            sys.exit("ERROR: npm not found on PATH")

    content = ANSI.sub(
        "", log.read_text(
            encoding="utf-8",
            errors="replace"
        )
    )
    lines = content.splitlines()

    if result.returncode == 0:
        print("PASS")
        summaries = [
            line for line in lines
            if SUMMARY.search(line)
        ]
        for line in summaries[-6:]:
            print(line[:500])
    else:
        failed.append(check)
        print(f"FAIL (exit {result.returncode})")

        errors = list(dict.fromkeys(
            line.strip()
            for line in lines
            if ERROR.search(line) and not NOISE.search(line)
        ))

        for line in errors[:args.max_errors]:
            print(line[:500])

        if len(errors) > args.max_errors:
            print(
                f"[{len(errors) - args.max_errors}"
                " additional matching lines]"
            )

        if not errors:
            print("\n".join(lines[-15:])[-4000:])

    print(f"Full log: {log.relative_to(ROOT)}")

# Last line states the verdict, so it survives `| tail`.
print(f"\nRESULT: {'FAIL (' + ', '.join(failed) + ')' if failed else 'PASS'}")
sys.exit(1 if failed else 0)