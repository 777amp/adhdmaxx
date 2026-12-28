# Batch 023: app/install.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-84fc6d72855d536596cc — P2 — While phase is 'working', only the swipe gesture is disabled. Android hardware back or a header back action can still unmount the screen; cleanup then

Status: rejected; origin: guru (model)
File: app/install.tsx · line: 24-50
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
While phase is 'working', only the swipe gesture is disabled. Android hardware back or a header back action can still unmount the screen; cleanup then calls job.done(result.current) with null while commit() is still running. The commit is not cancelled and can complete after the caller has been told the install was cancelled, while its success callback tries to update the unmounted screen and the result is lost.

**Suggested fix:**
Block all navigation while working, for example with usePreventRemove/beforeRemove plus Android BackHandler and disabling the header back button. Alternatively, do not report cancellation on unmount while commit is pending and arrange for the pending commit result to be reported safely.

## F-c3c685c4b1cfbfbd494d — P2 — The early-return path for a non-promoted plain script commits without cancelling any existing pending review. If another install review is already pen

Status: pending; origin: guru (model)
File: src/install-flow.ts · line: 24-27
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The early-return path for a non-promoted plain script commits without cancelling any existing pending review. If another install review is already pending, its Promise remains unresolved and its stale job stays in `job`, allowing an outdated install screen to complete later.

**Suggested fix:**
Cancel and clear any pending job before the early return, e.g. call `job?.done(null); job = undefined;` near the start of `installPicked`, before loading or committing.

## F-308add1b9a92fa8dc110 — P2 — The module-level `job` is never cleared when its `done` callback settles. After an install review completes or is cancelled, `pendingInstall()` contin

Status: pending; origin: guru (model)
File: src/install-flow.ts · line: 28-31
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The module-level `job` is never cleared when its `done` callback settles. After an install review completes or is cancelled, `pendingInstall()` continues returning the completed job and retaining its closures, so re-entering the install route can reopen a stale review and invoke an already-settled callback.

**Suggested fix:**
Wrap the resolver so settling clears the current job, e.g. `const finish = (result) => { if (job?.done === finish) job = undefined; done(result); }; job = { ...inspection, installed, join, done: finish };`.

