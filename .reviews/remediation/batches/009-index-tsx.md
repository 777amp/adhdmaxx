# Batch 009: app/index.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-a2afa154d54f — P3 — close() discards the setTimeout handle and flush() never cancels that timer. If onDismiss flushes a job first, the timer remains armed and can later f

Status: pending; origin: code-review (model)
File: app/index.tsx · line: 43-45
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
close() discards the setTimeout handle and flush() never cancels that timer. If onDismiss flushes a job first, the timer remains armed and can later flush a subsequently queued job before the newly closing Sheet has finished dismissing. The shared pending ref can also be overwritten before an earlier job runs.

**Suggested fix:**
Store the timeout handle in a ref, clear it in flush() and before scheduling another timeout, and flush or preserve any existing pending job before overwriting pending.current.

## G-ad94efec096f — P3 — createWorkspace accepts an empty or whitespace-only Alert.prompt result, trims it to an empty string, creates and activates that workspace, and opens 

Status: pending; origin: code-review (model)
File: app/index.tsx · line: 65-68
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
createWorkspace accepts an empty or whitespace-only Alert.prompt result, trims it to an empty string, creates and activates that workspace, and opens its settings. This leaves a blank workspace name in the header and workspace picker and an empty accessibility label. newFolder already guards its trimmed prompt input.

**Suggested fix:**
Trim the prompt result first and return without creating, activating, or navigating when it is empty, optionally showing a Name required alert.

