# Batch 005: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-79a76f6b22576e6cb113 — P3 — The committed ESLint report contains absolute developer home paths and embedded source. This leaks local environment information (`/home/bool/dexxx/ad

Status: pending; origin: guru (model)
File: eslint-report.json · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The committed ESLint report contains absolute developer home paths and embedded source. This leaks local environment information (`/home/bool/dexxx/adhdmaxx`) and makes the generated artifact non-portable across machines and CI.

**Suggested fix:**
Remove the generated report from the repository or generate it in CI with relative paths and without embedded `source`; add the report file to `.gitignore`.

