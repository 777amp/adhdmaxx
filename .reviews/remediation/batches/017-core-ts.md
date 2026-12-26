# Batch 017: src/core.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-56c5f2d7008c — P3 — Boolean flag 'byName' selects a second behavior

Status: pending; origin: repolens (heuristic)
File: src/core.ts · line: 67
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/core.ts:67 parameter 'byName' is a bool and the function branches on it. The two branches are two jobs.

**Suggested fix:**
Single responsibility: a boolean that picks a branch is two jobs in one function. A separate function for the 'byName' path is one option, so each job stays obvious.

## G-4b2ab50de9ad — P3 — groups() returns folder names verbatim, while visibleApps() interprets any group beginning with # as a tag group. A folder named #x and a tag named x 

Status: pending; origin: code-review (model)
File: src/core.ts · line: 67-80
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
groups() returns folder names verbatim, while visibleApps() interprets any group beginning with # as a tag group. A folder named #x and a tag named x therefore both produce the group #x (listed twice when both exist), and selecting it filters by tag x rather than by folder #x, making that folder unselectable.

**Suggested fix:**
Return namespaced group keys from groups() and parse those namespaces in visibleApps() (e.g. folder:<name> and tag:<name>, with the caller responsible for display labels), or escape/reject folder names beginning with # consistently in both functions.

## R-38c571987862 — P3 — Repeated unnamed numbers (3)

Status: pending; origin: repolens (heuristic)
File: src/core.ts · line: 92
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/core.ts:92 repeats 3 unnamed numbers (5, 2000, 200). 0, 1, and -1 are ignored.

**Suggested fix:**
Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.

