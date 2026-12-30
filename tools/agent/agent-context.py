#!/usr/bin/env python3
import argparse
import signal
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# Exit quietly when output is piped to `head`.
if hasattr(signal, "SIGPIPE"):
    signal.signal(signal.SIGPIPE, signal.SIG_DFL)

parser = argparse.ArgumentParser()
parser.add_argument("query", nargs="?")
parser.add_argument("--outline", nargs="+", metavar="FILE")
parser.add_argument("--regex", action="store_true")
parser.add_argument("--scope", nargs="+", default=[
    "src", "sdk", "tests", "test",
    "docs", "modules", "app", "examples",
    "plugins", "tools"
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

DECLARATION = re.compile(
    r"^(#{1,4} |\s*(export\s|(public |private )?(final )?(class|struct|func|enum) "
    r"|(async )?function |def |test\(|(Async)?Function\())"
    r"|^(const|let|type|interface) "
)

if args.outline:
    out = []
    for name in args.outline:
        full = (ROOT / name).resolve()
        if not full.is_relative_to(ROOT) or not full.is_file():
            parser.error(f"not a repository file: {name}")
        lines = full.read_text(encoding="utf-8", errors="replace").splitlines()
        out.append(f"=== {name} ({len(lines)} lines) ===")
        out.extend(
            f"{n:5d} | {line[:160]}"
            for n, line in enumerate(lines, 1)
            if DECLARATION.search(line)
        )
    text = "\n".join(out)
    if len(text) > args.max_chars:
        text = text[:args.max_chars] + "\n[truncated: outline fewer files]"
    print(text)
    raise SystemExit(0)

if args.query is None:
    parser.error("give a query or --outline FILE")

try:
    pattern = re.compile(
        args.query if args.regex else re.escape(args.query),
        re.IGNORECASE
    )
except re.error as error:
    parser.error(f"invalid regex: {error}")

EXTENSIONS = {
    ".ts", ".tsx", ".js", ".jsx", ".mjs",
    ".swift", ".kt", ".java", ".cpp", ".h",
    ".md", ".json", ".rs", ".c", ".py",
    ".mts", ".cjs"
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