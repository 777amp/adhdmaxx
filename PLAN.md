# Plan: batch 8 (0.8.0)
Goal: pinning and stable ids. Checkpoints: Phase 4 stable identifiers; Phase 9 pinned applications (moved earlier: small, uses the hold menu).
- [x] Pin/Unpin in hold menu; pinned apps sort first
- [x] newId(): time plus random suffix; existing ids unchanged
Acceptance: npm test, npm run check pass; docs/VALIDATION.md 0.8.0 check.
Files: app/index.tsx, src/core.ts, tests/core.test.ts, AGENTS.md (via apply.mjs)
