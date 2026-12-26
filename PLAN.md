# Plan: batch 3 (0.3.0)
Goal: Phase 3 design system foundation. Started before Phase 2 device checks (no dependency on them).
Checkpoints: color, typography, spacing/sizing tokens; list rows; inputs; loading/empty/error states.
- [x] src/ui.tsx: tokens, Action, Item, Field, State
- [x] Screens use them; home error clears and retries; missing app shows a message
Acceptance: npm test, npm run check pass; device: no layout regressions, dark mode, large text.
Decisions: extend src/ui.tsx; rejected: theme folder (not needed at this size).
Files: src/ui.tsx, app/*
Blockers: device checks need the iPhone.
