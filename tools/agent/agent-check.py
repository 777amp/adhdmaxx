#!/usr/bin/env python3
import argparse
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
    choices=["test", "typecheck", "check"],
    default=["test", "typecheck"]
)
parser.add_argument("--max-errors", type=int, default=20)
args = parser.parse_args()

LOGS.mkdir(parents=True, exist_ok=True)

ANSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
ERROR = re.compile(
    r"error|fail|exception|TS\d{4}",
    re.IGNORECASE
)
SUMMARY = re.compile(
    r"tests?|passed|failed|duration|suites?",
    re.IGNORECASE
)

failed = False

for check in args.checks:
    log = LOGS / f"{check}.log"

    print(f"\n=== {check.upper()} ===", flush=True)

    with log.open("w", encoding="utf-8") as output:
        result = subprocess.run(
            ["npm", "run", check],
            cwd=ROOT,
            stdout=output,
            stderr=subprocess.STDOUT,
            text=True
        )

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
        failed = True
        print(f"FAIL (exit {result.returncode})")

        errors = list(dict.fromkeys(
            line.strip()
            for line in lines
            if ERROR.search(line)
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

sys.exit(1 if failed else 0)