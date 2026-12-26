# Batch 014: sdk/host.d.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-02c8c051d4fb — P2 — launcher.get() exposes stable app ids, but launcher.app() addresses apps by mutable, non-unique name. Names can duplicate, including repeated Untitled

Status: pending; origin: code-review (model)
File: sdk/host.d.ts · line: 65-67
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
launcher.get() exposes stable app ids, but launcher.app() addresses apps by mutable, non-unique name. Names can duplicate, including repeated Untitled apps created by the launcher, and can change when an app is renamed, so a mini-app cannot reliably target a specific app.

**Suggested fix:**
Change launcher.app to address apps by the id already returned by get(), e.g. app(id: string, patch: ...). Keep any name-based overload only if it rejects ambiguous or missing names.

