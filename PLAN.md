# Plan: 0.55.3 — Roadmap 1 batch 2
Goal: close S03, S04; fix what the audit can prove.
Accept: findings and boundaries documented; fix covered by a test.
1. [x] S03 — docs/ARCHITECTURE.md — findings.
2. [x] S04 — docs/ARCHITECTURE.md — public boundary, versioning, migration.
3. [x] src/npm.ts — require() in comments/strings ignored (not inside `${}` of templates).
4. [x] src/testing.ts, app/{testing,settings,index}.tsx — no stale or empty test prompts.
- Rejected a full parser: a token regex covers the failing case.
Open: S01 device evidence, then Roadmap 2.
