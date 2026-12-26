# Batch 025: tests/core.test.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-f6a9672eb883 — P2 — Mega-file: tests/core.test.ts has 852 lines

Status: pending; origin: repolens (heuristic)
File: tests/core.test.ts · line: 1
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
This file is 852 lines (threshold 500). Large files are harder to review, test, and refactor safely.

**Suggested fix:**
Single responsibility: a file this long is often more than one job. Separating those jobs is one option, if it matches how this package is organized.

## R-7f1b1d68b74f — P3 — Eager string formatting in log call

Status: pending; origin: repolens (heuristic)
File: tests/core.test.ts · line: 800
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
tests/core.test.ts:800 builds the log message before the call. Pass a format string and arguments so a disabled level does no work.

**Suggested fix:**
Use the logger's format string and arguments.

