# Batch 018: src/folder.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-e0c84f8728bc — P2 — The cumulative size guard is checked only after item.bytes() loads the entire file. A picked folder containing a single file well above the 1 MB limit

Status: pending; origin: code-review (model)
File: src/folder.ts · line: 25-26
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The cumulative size guard is checked only after item.bytes() loads the entire file. A picked folder containing a single file well above the 1 MB limit therefore has that file fully read into memory before 'Folder is too large' is thrown, defeating the limit and risking jank or OOM instead of a fast rejection.

**Suggested fix:**
Check the File object's size metadata before reading: reject when total + item.size > 1_000_000, keep the post-read length check as a backstop, and only call bytes() for files within budget.

