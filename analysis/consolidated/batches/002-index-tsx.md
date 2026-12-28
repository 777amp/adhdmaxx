# Batch 002: app/index.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-e8ad1089496cf9a1564c — P2 — Uninstalling an app never clears its scheduled local notifications. The update/rollback and deactivation paths call clearNotifications, but the destru

Status: pending; origin: guru (model)
File: app/index.tsx · line: 156-160
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Uninstalling an app never clears its scheduled local notifications. The update/rollback and deactivation paths call clearNotifications, but the destructive uninstall handler only removes the stored app and refreshes. Notifications scheduled by the removed app can still fire.

**Suggested fix:**
After remove(app.id) succeeds, clear notifications for app.id when app.notify is set, then refresh; handle notification-clear failure without leaving the app installed.

## F-28f564cdbb9dcaf8d1d9 — P2 — replace() consumes update failures with fail and resolves, so setActive clears scheduled notifications immediately even if the disable update fails; s

Status: pending; origin: guru (model)
File: app/index.tsx · line: 162-168
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
replace() consumes update failures with fail and resolves, so setActive clears scheduled notifications immediately even if the disable update fails; swap() has the same issue because its .then runs after a failed replace. This can delete notifications while the app remains active. swap also invokes next(app) a second time.

**Suggested fix:**
Make replace return success or rethrow on failure, compute the updated app once, and call clearNotifications only after the store update has succeeded.

