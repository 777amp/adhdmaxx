# Plan: batch 2 (0.2.3)
Goal: harden the MVP runner. Checkpoints: Phase 0 "Reconcile documentation"; Phase 2 "Audit WebView isolation".
- [x] CSP base-uri/form-action, 50 msg/s limit, 1 MB storage quota per app
- [x] Docs reconciled, patch rules in AGENTS.md
Acceptance: tests and typecheck pass; docs/VALIDATION.md device checks 2-8 pass.
Decisions: guest WebRTC documented, not patched (deleting globals is bypassable).
Files: src/core.ts, src/store.ts, app/run/[id].tsx, tests/core.test.ts, docs/*, AGENTS.md
Validate: npm test && npm run check
Blockers: device checks need the iPhone.
