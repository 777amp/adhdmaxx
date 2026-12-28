# Batch 021: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-975235472d5cd20f78c9 — P1 — The 10-second startup guard is armed as soon as built?.html exists and is only cleared/recomputed when status/run/app/built?.html/waiting change. Ping

Status: pending; origin: guru (model)
File: eslint-report.json · line: 322
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The 10-second startup guard is armed as soon as built?.html exists and is only cleared/recomputed when status/run/app/built?.html/waiting change. Pings do not re-run the effect (beat is a ref), the timeout callback never inspects beat, and guest 'ui.render' calls only pause the countdown without disarming it. Consequently every mini-app that stays in the 'Running' state longer than ~10 s of wall time (excluding host-call time) is forcibly killed with 'Stopped: startup took over 10 s', even when it is responsive and pinging (e.g. a clock, timer, game or any interactive app left open).

**Suggested fix:**
Disarm the startup timer once the guest proves it is alive, e.g. track the first ping in state (setReady(true) in the 'ping' branch, include it in the effect deps and return early when ready), or at minimum guard the callback: `if (!beat.current) stop('Stopped: startup took over 10 s')`, and clear the timer when the first ping/heartbeat arrives.

## F-fa66b30e4a0b69a4a8e1 — P2 — The compile effect's success path commits shared refs after awaits without rechecking the cleanup flag. If the app or screen changes while collect/loa

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 174-180
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The compile effect's success path commits shared refs after awaits without rechecking the cleanup flag. If the app or screen changes while collect/loadState is pending, the stale effect still overwrites saved.current (and buildMs.current), potentially replacing the newer app's saved state; a later restart then injects the wrong saved data via setKeep(saved.current).

**Suggested fix:**
Capture the loaded value locally and check `if (left) return;` immediately after every await before mutating `saved.current` or `buildMs.current`; only commit when the effect still represents the current app.

## F-309722567311ac2d9160 — P2 — The stall watchdog returns only for `Stopped` and finished scripts, not for `Failed`. After a runtime error with a prior ping, it later calls `stop('S

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 234-243
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The stall watchdog returns only for `Stopped` and finished scripts, not for `Failed`. After a runtime error with a prior ping, it later calls `stop('Stopped: app not responding')`, overwriting the real `Failed` status and adding a misleading second error; compile failures retain the interval even though no guest exists.

**Suggested fix:**
Exclude `Failed` (and other terminal states where appropriate) from the watchdog effect, or explicitly stop/clear the interval when transitioning to `Failed`.

## F-a1c76f55fd773cf7a6f4 — P2 — Only `Stopped` is treated as terminal. An error message sets status to `Failed` but does not cancel active calls/requests/events, and the WebView rema

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 262-263
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Only `Stopped` is treated as terminal. An error message sets status to `Failed` but does not cancel active calls/requests/events, and the WebView remains mounted; subsequent messages still pass this guard and can continue dispatching host methods. Busy calls during failure also suppress the stall watchdog.

**Suggested fix:**
Make failure terminal: call `cancel()` and clear pending work when handling an error, reject or ignore further guest messages for failed runs, and unmount/disable the failed guest while preserving the error UI.

## F-9170625c30276e992ffd — P2 — After waiting for `update(...)`, the permission handler unconditionally pushes the granted key into the shared `grants` ref without rechecking the cur

Status: pending; origin: guru (model)
File: app/run/[id].tsx · line: 316-323
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
After waiting for `update(...)`, the permission handler unconditionally pushes the granted key into the shared `grants` ref without rechecking the current run/app. If focus moves to another app during the pending write, the key can be appended after the next app has reset grants, allowing that app to satisfy permission checks without prompting.

**Suggested fix:**
Capture the run/app identity before awaiting `update` and re-check it afterward before mutating `grants`; avoid a mutable grants ref shared across apps or key pending grants by app id and discard them when the id changes.

