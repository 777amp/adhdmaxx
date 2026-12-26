# Plan: batch 4 (0.4.0)
Goal: application shell actions. Checkpoints: Phase 3 contextual actions, settings navigation; Phase 4 rename/duplication, deletion/cleanup (moved earlier: the menu exposes them).
- [x] Hold menu: Edit, Duplicate, Delete
- [x] Settings screen: grid layout, versions
Acceptance: npm test, npm run check pass; docs/VALIDATION.md 0.4.0 checks.
Decisions: ActionSheetIOS (native, no dependency); rejected: custom menu. Copies start without storage permission.
Files: app/index.tsx, app/settings.tsx, src/core.ts, src/ui.tsx, tests/core.test.ts
Blockers: device checks need the iPhone.
