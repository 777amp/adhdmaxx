# Batch 019: src/fs.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-5d9f4b306491 — P2 — fsApply explicitly handles fs.list, fs.read, and fs.remove, but every other method falls through to the write path. An unsupported or misspelled metho

Status: pending; origin: code-review (model)
File: src/fs.ts · line: 7-16
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
fsApply explicitly handles fs.list, fs.read, and fs.remove, but every other method falls through to the write path. An unsupported or misspelled method such as fs.delete therefore creates or overwrites a file when supplied with a string instead of being rejected.

**Suggested fix:**
After the fs.remove branch, require method === 'fs.write'; throw an unknown-method error for any other method before treating value as file content.

