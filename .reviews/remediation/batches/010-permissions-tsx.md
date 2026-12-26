# Batch 010: app/permissions.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-89572411dbc6 — P2 — Failed notification cancellation after revoke has no retry path

Status: pending; origin: repolens (llm)
File: app/permissions.tsx · line: 19
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
take persists the revocation and calls setApps(next.apps) before awaiting clearNotifications. If cancellation fails, the catch in the button handler only shows an error. The permission is already revoked, so granted(app) no longer renders the notify row or Revoke all action for that app, removing the only visible way to retry cancellation from this screen. The error also reads as though the revoke failed when it actually succeeded.

**Suggested fix:**
Treat revocation and notification cancellation as a two-step operation with a recoverable failure state and a retry that re-runs clearNotifications for the app id even after notify has been revoked; this keeps recovery in take, the single-responsibility owner of revocation side effects. The project can decline the extra retry UI if stale scheduled notifications are an accepted trade-off, but that acceptance should be explicit.

## R-5cc931516cb9 — P3 — Missing code standards or linter configuration for Javascript/typescript

Status: pending; origin: repolens (heuristic)
File: app/permissions.tsx · line: 1
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
48 javascript/typescript files found (e.g. app/permissions.tsx) but no automated linter/formatter configuration (ESLint / Biome / Prettier) was detected.

**Suggested fix:**
Add automated standards configuration (e.g. ESLint / Biome / Prettier) to maintain consistent formatting and prevent styling debates in code reviews.

## R-888404feea80 — P3 — Screen load and error boilerplate is copied across routes

Status: pending; origin: repolens (llm)
File: app/permissions.tsx · line: 14
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
app/permissions.tsx, app/settings.tsx, app/index.tsx and app/edit/[id].tsx each define a fail helper that stores String(e), call load().then with a local setter, and represent loading and error with local state. app/_layout.tsx handles the same load pattern with an empty rejection handler instead.

**Suggested fix:**
Consider building the repeated load, fail and loading sequence on the existing store helpers. This is DRY because the same sequence is restated with different setters; you can decline it if each screen is expected to diverge deliberately.

## G-81ed65d8b456 — P3 — fail is the only code that sets error, and neither the successful load() handler nor a successful take() clears it. After any failure, a later success

Status: pending; origin: code-review (model)
File: app/permissions.tsx · line: 15-20
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
fail is the only code that sets error, and neither the successful load() handler nor a successful take() clears it. After any failure, a later successful reload or revoke leaves the old error banner displayed alongside current data for the life of the mounted screen.

**Suggested fix:**
Clear error on retry and success: call setError('') at the start of load/revoke attempts and in their success paths, including the load().then handler before setApps and after update/clearNotifications in take.

