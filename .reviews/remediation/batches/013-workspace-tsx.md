# Batch 013: app/workspace.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-56627a381faa — P2 — The membership patch is computed from render-time w.apps before the async update and setLib complete. Toggling two app switches before re-render makes

Status: pending; origin: code-review (model)
File: app/workspace.tsx · line: 60-64
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The membership patch is computed from render-time w.apps before the async update and setLib complete. Toggling two app switches before re-render makes the second patch omit the first toggle, so the first change is overwritten even though save merges the patch into the latest stored workspace.

**Suggested fix:**
Compute the new apps array inside the update callback from the latest stored workspace, or provide a dedicated toggleMembership update that derives apps from current state instead of capturing w.apps.

## G-8c21e80ce98a — P3 — setError is only called by fail and is never cleared. After a transient load or save failure, later successful operations update lib but the stale err

Status: pending; origin: code-review (model)
File: app/workspace.tsx · line: 15-23
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
setError is only called by fail and is never cleared. After a transient load or save failure, later successful operations update lib but the stale error banner remains visible for the life of the screen.

**Suggested fix:**
Clear the error before each load/save attempt and on success, for example setError('') in the then handlers before setLib.

