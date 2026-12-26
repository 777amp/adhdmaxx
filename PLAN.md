# Plan: batch 6 (0.6.0)
Goal: bring outside scripts in. Checkpoints: Phase 4 versioned manifest, JavaScript import.
- [x] parseImport: .js, or .json {manifest: 1, name, code}
- [x] Add menu: New script, Import file
Acceptance: npm test, npm run check pass; docs/VALIDATION.md 0.6.0 checks.
Decisions: expo-document-picker + expo-file-system; rejected: paste-only import. Manifest stays minimal; permissions granted only by the user. ZIP later.
Files: app/index.tsx, src/core.ts, tests/core.test.ts
Blockers: device checks need the iPhone.
