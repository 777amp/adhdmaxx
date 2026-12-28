# Batch 032: src/calls.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-aea38b5c15d741cc5dff — P2 — abort always records the key in aborted.current, even when it is aborting an already-running job. The key is never removed after the job finishes, so 

Status: rejected; origin: guru (model)
File: src/calls.tsx · line: 66-70
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
abort always records the key in aborted.current, even when it is aborting an already-running job. The key is never removed after the job finishes, so any later call with the same parent/id is immediately treated as cancelled at the preparation guard. The set also grows without bound until cancelAll.

**Suggested fix:**
Only add the key when no job exists, and consume/remove it when the prepared call checks cancellation (for example aborted.current.delete(key)), or clean it up when the job is inserted/finished.

## F-eece992797a25666f111 — P2 — started is incremented before the epoch/aborted/orphaned cancellation check. If cancelAll resets started while a call is awaiting load/collect, that s

Status: pending; origin: guru (model)
File: src/calls.tsx · line: 84-96
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
started is incremented before the epoch/aborted/orphaned cancellation check. If cancelAll resets started while a call is awaiting load/collect, that stale call resumes and increments started after the reset, then returns cancelled. The new run is left with a nonzero start count, which can make admit reject later calls based on a call that never started.

**Suggested fix:**
Do not increment started for a call that is rejected by the cancellation/orphan guard; check the epoch before incrementing or roll back the increment on cancellation, and reserve the count only for calls that will actually be inserted.

## F-3da99b631ef20206452c — P3 — Capping the active elapsed delta at 1000 ms undercounts runtime whenever the JS timer is delayed beyond one second while the app is active. A job can 

Status: pending; origin: guru (model)
File: src/calls.tsx · line: 110
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Capping the active elapsed delta at 1000 ms undercounts runtime whenever the JS timer is delayed beyond one second while the app is active. A job can therefore run past its configured timeout after a long JS stall, such as a slow compile or busy service callback.

**Suggested fix:**
Track active time via AppState transitions and reset the last timestamp on resume instead of capping every active interval; then count the full active delta on each tick.

