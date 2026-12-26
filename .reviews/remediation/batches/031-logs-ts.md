# Batch 031: src/logs.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-966572fc7e4f — P3 — compilePlace recognizes only .ts and .js extensions, so errors from .tsx and .jsx files handled elsewhere return undefined and lose their source locat

Status: pending; origin: code-review (model)
File: src/logs.ts · line: 14-15
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
compilePlace recognizes only .ts and .js extensions, so errors from .tsx and .jsx files handled elsewhere return undefined and lose their source location. It also suppresses the filename only for main.ts, although compile() uses the synthetic main.js name for the JavaScript entry point.

**Suggested fix:**
Extend the extension alternation to ts, tsx, js, and jsx, preferably case-insensitively, and suppress the filename for synthetic main.ts and main.js entry points alike.

