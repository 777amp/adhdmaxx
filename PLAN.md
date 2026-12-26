# Plan: batch 9 (0.9.0)
Goal: readable errors. Checkpoints: Phase 5 structured error reporting; Phase 8 log filtering, error location.
- [x] log/warn/error levels, colors, Errors only toggle
- [x] Runtime errors show the source line (syntax errors show none)
Acceptance: npm test, npm run check pass; docs/VALIDATION.md 0.9.0 check.
Decisions: measure the wrapper line offset at runtime; rejected: hardcoded offset.
Files: src/core.ts, src/ui.tsx, app/run/[id].tsx, tests/core.test.ts
Blockers: line numbers tested in Node only; error location stays unticked until seen on iPhone.
