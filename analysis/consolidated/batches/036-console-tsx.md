# Batch 036: src/console.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-55cb30374562ff0a0d5c — P3 — The ScrollView scrolls to the end unconditionally whenever its content size changes. Because content size changes on every new log entry (and when the

Status: pending; origin: guru (model)
File: src/console.tsx · line: 63-67
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The ScrollView scrolls to the end unconditionally whenever its content size changes. Because content size changes on every new log entry (and when the filter chips / search row appear), a user who scrolls up to inspect earlier output during a running mini app is immediately yanked back to the bottom, making console history effectively unreadable until the run stops.

**Suggested fix:**
Track whether the user is near the bottom (e.g. record contentSize.height, layoutMeasurement.height and contentOffset.y in onScroll, resetting the flag when the user scrolls up) and only call scrollToEnd in onContentSizeChange when that flag is set, so auto-follow stops once the user scrolls back through history.

