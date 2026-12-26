# Batch 029: src/file-explorer.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-77f9fe594d5c — P3 — Function 'FileExplorer' has 9 parameters

Status: pending; origin: repolens (heuristic)
File: src/file-explorer.tsx · line: 13
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/file-explorer.tsx:13 function 'FileExplorer' defines 9 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.

**Suggested fix:**
Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.

## R-0289b6c12c9d — P3 — Function 'function' has 8 parameters

Status: pending; origin: repolens (heuristic)
File: src/file-explorer.tsx · line: 15
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/file-explorer.tsx:15 function 'function' defines 8 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.

**Suggested fix:**
Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.

## R-9c8e99900160 — P3 — Repeated literal 3

Status: pending; origin: repolens (heuristic)
File: src/file-explorer.tsx · line: 15
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/file-explorer.tsx:15 uses the unnamed number 3 more than once in the same function. 0, 1, and -1 are ignored.

**Suggested fix:**
A repeated 3 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.

