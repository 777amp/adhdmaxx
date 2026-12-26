import json
import os
from pathlib import Path
import re
import sys


def inline(value):
    text = " ".join(str(value).split())
    fence = "`" * (1 + max(map(len, re.findall(r"`+", text)), default=0))
    return f"{fence} {text} {fence}"


def text_block(value):
    text = str(value).strip()
    fence = "`" * max(3, 1 + max(map(len, re.findall(r"`+", text)), default=0))
    return f"{fence}text\n{text}\n{fence}"


def preview_lines(report):
    yield f"Files selected: {report.get('reviewable_count', 0)}"
    yield f"Files excluded: {report.get('excluded_count', 0)}"
    yield ""
    yield "Preview only. No model was called."
    for heading, selected in (("Selected files", True), ("Excluded files", False)):
        files = [entry for entry in (report.get("files") or []) if entry.get("will_review") is selected]
        if files:
            yield f"\n## {heading}\n"
        for entry in files:
            reason = entry.get("exclude_reason")
            suffix = f" ({inline(reason)})" if reason else ""
            yield f"- {inline(entry.get('path', 'Unknown file'))}{suffix}"


def review_lines(report):
    state = str(report.get("status", "unknown"))
    yield f"Status: {state if state.isidentifier() else 'see JSON report'}"
    comments = report.get("comments") or []
    warnings = report.get("warnings") or []
    yield f"Findings: {len(comments)}"
    if (report.get("summary") or {}).get("budget_exceeded"):
        yield "\nThe scan stopped early after reaching its token budget."
    llm = report.get("llm") or {}
    if llm.get("model"):
        yield f"Model: {inline(llm.get('provider', ''))} / {inline(llm['model'])}"

    overview = report.get("project_summary") or report.get("message")
    if overview:
        yield "\n## Overview\n"
        yield text_block(overview)

    for comment in comments:
        path = comment.get("path", "Unknown file")
        start = comment.get("start_line")
        end = comment.get("end_line")
        if type(start) is int and start > 0:
            path = f"{path}:{start}"
            if type(end) is int and end > start:
                path = f"{path}–{end}"
        yield f"\n### {inline(comment.get('severity') or 'unrated')} · {inline(path)}\n"
        if comment.get("content"):
            yield text_block(comment["content"])
        if comment.get("suggestion_code"):
            yield "\nSuggested change\n"
            yield text_block(comment["suggestion_code"])

    if warnings:
        yield "\n## Warnings\n"
        for warning in warnings:
            if warning.get("file"):
                yield inline(warning["file"])
            yield text_block(warning.get("message") or warning.get("type") or "See JSON report.")


def main():
    report_dir = Path(sys.argv[1])
    preview = sys.argv[2] == "true"
    report = json.loads((report_dir / "review.json").read_text(encoding="utf-8"))
    run_url = f"{os.environ['GITHUB_SERVER_URL']}/{os.environ['GITHUB_REPOSITORY']}/actions/runs/{os.environ['GITHUB_RUN_ID']}"
    heading = "Open Code Review preview" if preview else "Open Code Review"
    lines = [
        f"# {heading}",
        "",
        f"[Workflow run]({run_url})",
        f"Commit: {inline(os.environ['GITHUB_SHA'])}",
        f"Folder: {inline(sys.argv[3])}",
        "",
    ]
    lines.extend(preview_lines(report) if preview else review_lines(report))
    (report_dir / "review.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
        summary.write(f"## {heading}\n\n")
        if preview:
            summary.write(f"Files selected: {report.get('reviewable_count', 0)}\n")
        else:
            status = str(report.get("status", "unknown"))
            summary.write(f"Status: {status if status.isidentifier() else 'see report'}\n")
            summary.write(f"Findings: {len(report.get('comments') or [])}\n")
            summary.write(f"Warnings: {len(report.get('warnings') or [])}\n")
            if (report.get("summary") or {}).get("budget_exceeded"):
                summary.write("\nThe scan stopped early after reaching its token budget.\n")


if __name__ == "__main__":
    main()
