"""Publish only report data from a review artifact, not raw logs or private state."""
import argparse
import json
from pathlib import Path
import re

PATTERN = re.compile(r"gate_review_report_[A-Za-z0-9_-]+\.(?:md|json|sarif\.json)$")
TOP_LEVEL = {"status.json", "selection.json", "preview.json", "review.json",
             "review.md", "recovered-findings.json", "progress.jsonl"}
SECRET = re.compile(
    r"(?i)(?:sk-(?:or-v1-|proj-)?[A-Za-z0-9_-]{24,}|gh[pousr]_[A-Za-z0-9_]{30,}|"
    r"github_pat_[A-Za-z0-9_]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[A-Z0-9]{16})"
)


def publish(source, root, reviewer, stem):
    if reviewer not in {"repolens", "code-review"} or not re.fullmatch(r"[0-9]+-[0-9]+", stem):
        raise ValueError("Invalid report destination")
    root = root.resolve()
    base = root / ".reviews" / reviewer
    target = base / stem
    for p in (root / ".reviews", base, target, base / "latest.md"):
        if p.is_symlink():
            raise ValueError("Review destination must not contain symlinks")
    status = json.loads((source / "status.json").read_text())
    if status.get("mode") == "preview":
        raise ValueError("Preview runs must not publish live reports")
    files = []
    for p in sorted(source.rglob("*")):
        if p.is_symlink() or not p.is_file():
            continue
        rel = p.relative_to(source)
        if not ((len(rel.parts) == 1 and p.name in TOP_LEVEL)
                or (len(rel.parts) == 2 and rel.parts[0] in {"review", "preview"}
                    and PATTERN.fullmatch(p.name))):
            continue
        if p.stat().st_size > 10 * 1024 * 1024:
            raise ValueError("Report file too large to publish")
        content = p.read_text(encoding="utf-8")
        content = SECRET.sub("[REDACTED]", content)
        dest = target / rel
        if dest.is_symlink() or dest.parent.is_symlink():
            raise ValueError("Review destination must not contain symlinks")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(content, encoding="utf-8")
        files.append(rel.as_posix())
    latest = base / "latest.md"
    title = "RepoLens" if reviewer == "repolens" else "Code Review"
    lines = [f"# Latest {title} review", "", f"Run: {stem}", "",
             f"Status: {status.get('status', 'unknown')}", "",
             f"Source commit: `{status.get('commit', 'unknown')}`", "", "## Report files", ""]
    for name in files:
        if name.startswith("preview/") or name == "preview.json":
            continue
        lines.append(f"- [{name}]({stem}/{name})")
    # A retry of an older workflow must not replace the latest newer report.
    previous = re.search(r"^Run: ([0-9]+)-([0-9]+)$", latest.read_text() if latest.exists() else "", re.M)
    if not previous or tuple(map(int, stem.split("-"))) >= tuple(map(int, previous.groups())):
        latest.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return files


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("root", type=Path)
    parser.add_argument("reviewer")
    parser.add_argument("stem")
    args = parser.parse_args()
    print(f"Saved {len(publish(args.source, args.root, args.reviewer, args.stem))} report files")
