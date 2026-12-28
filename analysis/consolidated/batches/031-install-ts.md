# Batch 031: src/install.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-49c2a7e2eb668cc354d5 — P2 — `release()` normalizes a missing `needs` field to `[]`. When a pre-0.54 legacy app with `needs === undefined` is updated, `previous: release(app)` sto

Status: pending; origin: guru (model)
File: src/install.ts · line: 72-93
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`release()` normalizes a missing `needs` field to `[]`. When a pre-0.54 legacy app with `needs === undefined` is updated, `previous: release(app)` stores `needs: []`. On rollback, `app.previous.needs` is truthy, so the guard takes the `dropped(app.needs, app.previous.needs)` branch and revokes every permission the current release requested, instead of taking nothing from the legacy release as intended.

**Suggested fix:**
Preserve the absence of `needs` when storing a previous release, e.g. keep `needs` undefined in `release()` or store `previous` with `app.needs` unnormalized, and treat only a genuinely present array (including `[]`) as a recorded `needs` list in rollback.

