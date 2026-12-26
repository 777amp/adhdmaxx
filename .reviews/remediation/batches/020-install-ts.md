# Batch 020: src/install.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-21cbd4005769 — P2 — For a standalone JSON package, verified is derived solely from JSON.parse(text).integrity !== undefined and is then rendered as 'Checksums verified'. 

Status: pending; origin: code-review (model)
File: src/install.ts · line: 34-44
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
For a standalone JSON package, verified is derived solely from JSON.parse(text).integrity !== undefined and is then rendered as 'Checksums verified'. Presence of an integrity field is not a successful comparison against the code/files, so an arbitrary or mismatched integrity value can be presented as verified.

**Suggested fix:**
Make the JSON parser/pack reader return an actual verification result: compute the expected checksum over the canonical code/files, throw on mismatch, and set verified only when a present checksum matches.

