#!/usr/bin/env python3
import argparse
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

parser = argparse.ArgumentParser()
parser.add_argument("query")
parser.add_argument("--regex", action="store_true")
parser.add_argument("--scope", nargs="+", default=[
    "src", "sdk", "tests", "test",
    "docs", "modules", "app", "examples"
])
parser.add_argument("--context", type=int, default=6)
parser.add_argument("--max-files", type=int, default=8)
parser.add_argument("--max-chars", type=int, default=12000)
parser.add_argument("--max-matches", type=int, default=4)
parser.add_argument("--include-archive", action="store_true")
args = parser.parse_args()

if min(
    args.max_files, args.max_chars,
    args.max_matches
) < 1 or args.context < 0:
    parser.error("Invalid output limits")

pattern = re.compile(
    args.query if args.regex else re.escape(args.query),
    re.IGNORECASE
)

EXTENSIONS = {
    ".ts", ".tsx", ".js", ".jsx", ".mjs",
    ".swift", ".kt", ".java", ".cpp", ".h",
    ".md", ".json", ".rs", ".c", ".py"
}

EXCLUDED = {
    "node_modules", ".git", ".agent",
    ".expo", "dist", "build", "Pods",
    "__MACOSX", "__pycache__", "coverage"
}

def priority(path):
    name = path.as_posix()

    if name.startswith("sdk/"):
        return 1
    if (
        ".test." in name
        or ".spec." in name
        or name.startswith(("tests/", "test/"))
    ):
        return 2
    if name.startswith(("src/", "modules/", "app/")):
        return 0
    if name.startswith("docs/"):
        return 3
    return 4

def repository_files():
    result = subprocess.check_output([
        "git", "-C", str(ROOT),
        "ls-files", "--cached", "--others",
        "--exclude-standard", "-z"
    ])

    for name in sorted(set(result.split(b"\0"))):
        if not name:
            continue

        path = Path(name.decode("utf-8"))

        if not any(
            path == Path(scope)
            or Path(scope) in path.parents
            for scope in args.scope
        ):
            continue

        if any(part in EXCLUDED for part in path.parts):
            continue

        if (
            not args.include_archive
            and "archive" in path.parts
        ):
            continue

        if path.name == "CODEBASE_CONTEXT.md":
            continue

        if path.suffix.lower() not in EXTENSIONS:
            continue

        full = ROOT / path

        if (
            full.is_symlink()
            or not full.is_file()
            or not full.resolve().is_relative_to(ROOT)
            or full.stat().st_size > 2_000_000
        ):
            continue

        yield path

def merge_ranges(matches, total):
    ranges = []

    for index in matches[:args.max_matches]:
        start = max(0, index - args.context)
        end = min(total, index + args.context + 1)

        if ranges and start <= ranges[-1][1]:
            ranges[-1][1] = max(ranges[-1][1], end)
        else:
            ranges.append([start, end])

    return ranges

results = []

for path in repository_files():
    lines = (ROOT / path).read_text(
        encoding="utf-8",
        errors="replace"
    ).splitlines()

    matches = [
        index for index, line in enumerate(lines)
        if pattern.search(line)
    ]

    if matches:
        results.append((path, lines, matches))

results.sort(key=lambda item: (
    priority(item[0]),
    -min(len(item[2]), 10),
    str(item[0])
))

header = (
    f"QUERY: {args.query}\n"
    f"MATCHING FILES: {len(results)}\n"
    f"TOTAL MATCHES: "
    f"{sum(len(item[2]) for item in results)}\n"
)

output = [header]
used = len(header)
shown = 0

for path, lines, matches in results[:args.max_files]:
    section = [
        f"\n=== {path} ({len(matches)} matches) ==="
    ]

    match_set = set(matches)

    for start, end in merge_ranges(matches, len(lines)):
        section.append(f"--- lines {start + 1}-{end} ---")

        for index in range(start, end):
            marker = ">" if index in match_set else " "
            section.append(
                f"{marker}{index + 1:5d} | "
                f"{lines[index][:500]}"
            )

    if len(matches) > args.max_matches:
        section.append("[Additional matches omitted]")

    block = "\n".join(section) + "\n"

    if used + len(block) > args.max_chars - 200:
        if shown == 0:
            remaining = max(
                0, args.max_chars - used - 200
            )
            output.append(block[:remaining])
            output.append("\n[Excerpt truncated]\n")
            shown += 1
        break

    output.append(block)
    used += len(block)
    shown += 1

if not results:
    output.append(
        "\nNo matches. Try a broader query or scope."
    )
elif shown < len(results):
    output.append(
        f"\n[{len(results) - shown} files omitted]"
        "\nNarrow query or increase output limits."
    )

print("".join(output)[:args.max_chars])