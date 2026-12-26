# Batch 036: tsconfig.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-d4cf333f9637 — P3 — Tests are excluded from strict TypeScript checking

Status: pending; origin: repolens (llm)
File: tsconfig.json · line: 9
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
tsconfig.json enables strict mode but excludes tests, while tests/core.test.ts uses any[] and any window objects for guest and host messages. Changes to parseEvent, guest HTML or host payload shapes therefore receive no strict type checking in the test harness.

**Suggested fix:**
Consider including tests in the existing typecheck step, using the strict settings already chosen for the app. This keeps one source of truth for the host contract; you can decline only if the existing check command already typechecks tests through another evidenced path.

