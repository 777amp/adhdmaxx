# Plan: batch 5 (0.5.0)
Goal: find and share mini-apps; fix editor keyboard handling. Checkpoints: Phase 4 search/sorting, export/sharing; Phase 3 keyboard.
- [x] Header search, Sort by name setting
- [x] Share code from hold menu (source text only; packages later)
- [x] Editor uses native keyboard insets instead of a fixed offset
Acceptance: npm test, npm run check pass; docs/VALIDATION.md 0.5.0 checks.
Decisions: RN Share; rejected: file export (needs package format first).
Files: app/*, src/core.ts, src/store.ts, tests/core.test.ts
Blockers: keyboard item stays unticked until checked on iPhone.
