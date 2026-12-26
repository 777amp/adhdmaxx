# Batch 015: src/compile.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-2946f9282f6d — P2 — MODULE only detects import or export declarations at the start of a line. Valid JavaScript such as `function id(x) { return x; } export { id };` there

Status: pending; origin: code-review (model)
File: src/compile.ts · line: 4-9
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
MODULE only detects import or export declarations at the start of a line. Valid JavaScript such as `function id(x) { return x; } export { id };` therefore takes the early return unchanged, leaving ESM export syntax in output that is supposed to be plain CommonJS and causing a syntax/load failure.

**Suggested fix:**
Replace the line-start-only heuristic with token-aware detection of import/export declarations at any statement boundary, or run the Sucrase imports transform for all JavaScript inputs instead of bypassing it.

