# Batch 035: src/store.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-22d21d132b75 — P3 — Eager string formatting in log call

Status: pending; origin: repolens (heuristic)
File: src/store.ts · line: 21
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/store.ts:21 builds the log message before the call. Pass a format string and arguments so a disabled level does no work.

**Suggested fix:**
Use the logger's format string and arguments.

## G-3cc9f4d7c8dd — P3 — packageSource uses a non-atomic check-fetch-store sequence with no in-flight deduplication. Concurrent calls for the same uncached URL can all miss th

Status: pending; origin: code-review (model)
File: src/store.ts · line: 48-55
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
packageSource uses a non-atomic check-fetch-store sequence with no in-flight deduplication. Concurrent calls for the same uncached URL can all miss the cache, download the package multiple times, receive different texts if the origin changes, and race on setItem so an older slower response can overwrite a newer cached value.

**Suggested fix:**
Keep an in-flight Promise map keyed by URL, share a single fetch/cache-store operation for concurrent callers, and delete the map entry in a finally block.

## G-4cd0d6bfb28e — P3 — remove() deletes the library entry first and then sequentially awaits data, fs, secrets and notification cleanup. If any cleanup step rejects, the rem

Status: pending; origin: code-review (model)
File: src/store.ts · line: 85-90
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
remove() deletes the library entry first and then sequentially awaits data, fs, secrets and notification cleanup. If any cleanup step rejects, the remaining steps are skipped and the deleted app no longer appears in the library for a UI retry, leaving orphaned data/secrets/notifications.

**Suggested fix:**
Attempt every cleanup step independently with per-step try/catch or Promise.allSettled over the queued jobs, collecting the first error and throwing only after all cleanup steps have been attempted.

