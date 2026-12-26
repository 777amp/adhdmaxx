# Batch 027: package.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-897c84b3dfe1 — P3 — Missing Dependabot / CodeQL for dependency ecosystem

Status: pending; origin: repolens (heuristic)
File: package.json · line: 1
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
Package manifest(s) present (e.g. package.json) but Dependabot and CodeQL automation was not found under .github/.

**Suggested fix:**
Add `.github/dependabot.yml` and a CodeQL (or equivalent SCA/SAST) workflow so dependency and code alerts run continuously.

