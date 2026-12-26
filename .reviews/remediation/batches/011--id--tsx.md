# Batch 011: app/run/[id].tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-07af338078e8 — P2 — If load() rejects, app stays undefined and status stays Running. The screen then renders neither the not-found State (which requires app === null), a 

Status: pending; origin: code-review (model)
File: app/run/[id].tsx · line: 128-134
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
If load() rejects, app stays undefined and status stays Running. The screen then renders neither the not-found State (which requires app === null), a WebView (which requires built html), nor, for a normal launch, the console (which requires broken or dev); the header is also forced off for app === undefined, leaving a blank screen with the error hidden. The rejection callback also ignores left, so an abandoned load can log after blur/refocus.

**Suggested fix:**
Guard the rejection handler with left and set a dedicated failed-load state that renders the error and an exit affordance, set status to Failed so the console is visible, and log only while this focus is current.

## G-e19a1264609b — P2 — The background handler sets paused only for Running/Done but calls stop() unconditionally. Backgrounding a Failed or already Stopped app therefore ove

Status: pending; origin: code-review (model)
File: app/run/[id].tsx · line: 135-142
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The background handler sets paused only for Running/Done but calls stop() unconditionally. Backgrounding a Failed or already Stopped app therefore overwrites its status with Stopped and adds a misleading Stopped in background error; repeated background cycles can repeat the log. On foreground paused is false, so it does not auto-restart and the original Failed state is lost.

**Suggested fix:**
Compute whether the previous status was Running or Done first and call stop() only in that case; do not log or overwrite status when already Failed or Stopped.

## G-965c94cbcc54 — P2 — The 10s timer starts when the app object is set, before built.html exists or the WebView mounts, so a compile/collect lasting over 10s stops the run b

Status: pending; origin: code-review (model)
File: app/run/[id].tsx · line: 149-154
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The 10s timer starts when the app object is set, before built.html exists or the WebView mounts, so a compile/collect lasting over 10s stops the run before guest code starts and the later html is suppressed while Stopped. It is also cleared and rearmed for a full 10s whenever waiting returns to zero, so sequential or periodic host calls during startup can indefinitely defer the supposed total-startup deadline.

**Suggested fix:**
Start an absolute deadline only when built html/WebView is mounted, reset it in restart, and when a host call opens pause only by subtracting elapsed waiting time or scheduling remaining time rather than granting a fresh 10s after each call.

## R-7e009a5cec88 — P3 — Repeated literal 1024

Status: pending; origin: repolens (heuristic)
File: app/run/[id].tsx · line: 61
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
app/run/[id].tsx:61 uses the unnamed number 1024 more than once in the same function. 0, 1, and -1 are ignored.

**Suggested fix:**
A repeated 1024 is easier to change under one name, if each use means the same thing. Naming it is a suggestion.

