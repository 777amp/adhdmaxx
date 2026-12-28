# Batch 010: app/settings.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-fed74c46fef2f30c868a — P3 — Once any load or update failure sets error, no success path clears it. A transient write failure therefore leaves the error banner visible even after 

Status: pending; origin: guru (model)
File: app/settings.tsx · line: 15-38
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Once any load or update failure sets error, no success path clears it. A transient write failure therefore leaves the error banner visible even after subsequent preference changes are saved successfully.

**Suggested fix:**
Clear the error on successful load/update (for example by handling the update promise with a success callback that calls setError('')) so recovered failures do not leave stale UI state.

## F-a4d90fa5987c82bcbabe — P3 — The checked-in lint report records that app/settings.tsx imports `Stack` from expo-router without ever using it, leaving dead code and a persistent wa

Status: pending; origin: guru (model)
File: eslint-report.json · line: 326-332
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The checked-in lint report records that app/settings.tsx imports `Stack` from expo-router without ever using it, leaving dead code and a persistent warning in the committed report.

**Suggested fix:**
Remove the unused `Stack` import from app/settings.tsx (or use it if a header configuration was intended).

## F-dc31f2b77d8e1f41b6b3 — P3 — In the embedded app/settings.tsx, preference changes update local state optimistically before persistence. If update() rejects, fail only sets the err

Status: pending; origin: guru (model)
File: eslint-report.json · line: 347
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
In the embedded app/settings.tsx, preference changes update local state optimistically before persistence. If update() rejects, fail only sets the error banner while prefs/theme remain changed, so the UI shows an unsaved value that will revert on reload; the stale error is also not cleared by later successful updates.

**Suggested fix:**
Await update() and revert prefs (and reapply the previous theme) in the catch path, and clear the error after successful persistence.

