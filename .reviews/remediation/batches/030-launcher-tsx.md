# Batch 030: src/launcher.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-e1935c6e8f1c — P3 — The automatic tint index is computed modulo KEYS.length - 1, so the last accent can never be assigned to an app without an explicit tint, even though 

Status: pending; origin: code-review (model)
File: src/launcher.tsx · line: 11-11
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The automatic tint index is computed modulo KEYS.length - 1, so the last accent can never be assigned to an app without an explicit tint, even though that accent is presented as a selectable color elsewhere.

**Suggested fix:**
Change `% (KEYS.length - 1)` to `% KEYS.length` so every accent is reachable.

## R-7c3117db4778 — P3 — Repeated unnamed numbers (3)

Status: pending; origin: repolens (heuristic)
File: src/launcher.tsx · line: 15
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/launcher.tsx:15 repeats 3 unnamed numbers (0.23, 2, 28). 0, 1, and -1 are ignored.

**Suggested fix:**
Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.

## R-b2c5b0cd1d70 — P3 — Function 'Tile' has 7 parameters

Status: pending; origin: repolens (heuristic)
File: src/launcher.tsx · line: 37
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/launcher.tsx:37 function 'Tile' defines 7 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.

**Suggested fix:**
Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.

