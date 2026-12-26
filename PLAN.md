# Plan: batch 7 (0.7.0)
Goal: restore the master roadmap; stop a running mini-app. Checkpoints: Phase 5 execution cancellation.
- [x] docs/ROADMAP.md restored from the master, ticks brought up to date
- [x] Runner header: Stop while loaded, Restart once stopped or failed
Acceptance: npm test, npm run check pass; docs/VALIDATION.md 0.7.0 check.
Decisions: Stop unmounts the WebView; rejected: in-guest cancel flag (cannot interrupt loops).
Files: app/run/[id].tsx, docs/*
