# Batch 006: src/pack.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-ca1c3a1d5ca3 — P3 — Repeated unnamed numbers (2)

Status: pending; origin: repolens (heuristic)
File: src/pack.ts · line: 19
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/pack.ts:19 repeats 2 unnamed numbers (2, 3). 0, 1, and -1 are ignored.

**Suggested fix:**
Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.

## G-79efe813cc95 — P3 — Wasm validation checks only the four magic bytes. A file containing just the magic, or magic followed by invalid version bytes, is accepted as a .wasm

Status: pending; origin: code-review (model)
File: src/pack.ts · line: 32-35
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Wasm validation checks only the four magic bytes. A file containing just the magic, or magic followed by invalid version bytes, is accepted as a .wasm module and stored; failure is deferred until a runtime loader or guest code tries to use it instead of being reported at import.

**Suggested fix:**
Require at least 8 bytes and check the version bytes 4-7 are 01 00 00 00 in addition to the magic.

## R-4a730002c777 — P3 — Function 'zipApp' has 12 parameters

Status: pending; origin: repolens (heuristic)
File: src/pack.ts · line: 52
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/pack.ts:52 function 'zipApp' defines 12 parameters. A function is flagged at 7 or more, not counting self, cls, *args, or **kwargs.

**Suggested fix:**
Interface segregation: a long parameter list passes several ideas in one call. Grouping the ones that travel together is an option, when they are one concept.

## G-8a62e548701c — P3 — parseZip returns only .pack and readAsset uses it for picked .zip files, discarding readPackage's verified flag. A package whose contents fail manifes

Status: pending; origin: code-review (model)
File: src/pack.ts · line: 91
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
parseZip returns only .pack and readAsset uses it for picked .zip files, discarding readPackage's verified flag. A package whose contents fail manifest integrity verification is therefore indistinguishable from a verified package to editor import callers, losing the corruption/tampering signal.

**Suggested fix:**
Propagate verified alongside the pack through parseZip/readAsset and warn or reject on mismatch, or make parseZip throw when an integrity block is present but verification fails.

