# Plan: 0.60.5 (S68-B fixes)
1. [x] Fix `sql.migrate` failing with "table t already exists": writes ran twice (src/db.ts, src/db-native.ts).
2. [x] Test runs record output and pass/fail for Export report.
Stop before S66 (native).

## Acceptance
`npm test`, `npm run typecheck`; device checks in Settings > What to test.
