# Batch 005: src/pack.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-7739183bced4 — P1 — The 500 KB unpacked limit is enforced from f.originalSize, the uncompressed size declared in the ZIP central directory, and the actual-vs-declared len

Status: pending; origin: code-review (model)
File: src/pack.ts · line: 65-83
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The 500 KB unpacked limit is enforced from f.originalSize, the uncompressed size declared in the ZIP central directory, and the actual-vs-declared length check runs only after unzipSync returns. A crafted archive can declare a small size while its deflate stream expands far beyond TOTAL, so inflated output is allocated before this code can reject it, exhausting memory on a phone.

**Suggested fix:**
Do not treat declared sizes as the security boundary: inflate through a streaming API, count actual output bytes per entry and in total, and abort as soon as TOTAL is exceeded; retain declared-size checks only as an early filter.

## G-9dc7882f6595 — P2 — checkFiles counts text size with t.length, which is UTF-16 code units, not UTF-8 bytes. For example, 200,000 three-byte characters count as 200,000 bu

Status: pending; origin: code-review (model)
File: src/pack.ts · line: 39-42
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
checkFiles counts text size with t.length, which is UTF-16 code units, not UTF-8 bytes. For example, 200,000 three-byte characters count as 200,000 but encode to 600,000 bytes, passing checkFiles while zipApp produces an archive whose unpacked size exceeds TOTAL and readPackage then rejects.

**Suggested fix:**
Measure non-binary entries by encoded byte length, e.g. use strToU8(t).length instead of t.length in the TOTAL calculation.

## G-cb61d689ed93 — P2 — zipApp never runs checkFiles or aggregate count/size validation, while readPackage enforces file-count, total-size, and reserved-name rules. A Pack wi

Status: pending; origin: code-review (model)
File: src/pack.ts · line: 52-58
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
zipApp never runs checkFiles or aggregate count/size validation, while readPackage enforces file-count, total-size, and reserved-name rules. A Pack with 51 files, code plus files over the limit, or a stale opposite reserved entry (main.js when ts is true, or main.ts when false) produces a ZIP that this app itself rejects on re-import.

**Suggested fix:**
Before zipSync, validate files with checkFiles, reject reserved entry names in files, and verify the total entry count and encoded byte total including code and manifest against the same limits readPackage enforces.

## G-65c52c9b2e76 — P2 — The manifest selector takes the first manifest.json in ZIP entry order. A package may legitimately contain an ordinary sub/manifest.json file, and zip

Status: pending; origin: code-review (model)
File: src/pack.ts · line: 96-100
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The manifest selector takes the first manifest.json in ZIP entry order. A package may legitimately contain an ordinary sub/manifest.json file, and zipApp writes user files before the root manifest, so the selector picks the nested file, sets root to sub/, and then the root manifest and entry fail the startsWith(root) check. A package the app itself exported can become unimportable.

**Suggested fix:**
Prefer an exact root manifest first (Object.hasOwn(raw, 'manifest.json') ? 'manifest.json' : nested match), and only fall back to a one-folder manifest when no root manifest exists.

