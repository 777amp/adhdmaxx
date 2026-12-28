# Plan: 0.57.0 — Roadmap 7 batch 1 (S60, S65). Needs new IPA.
Goal: native capability discovery + persistent security-scoped folders (`host.folders`).
1. [x] S60 omit missing native capabilities from host.capabilities; calls reject `unsupported`.
2. [x] S65 local Swift module modules/adhd-folders (pick, bookmark, coordinated ops in granted root).
3. [x] S65 `folders` permission, types, reference, docs, tests, device checks.
4. [ ] Device: build IPA, Settings > Testing. S65 stays [~] until it passes.
Acceptance: grant survives relaunch; escapes refused; Expo Go / old IPA rejects `unsupported`.

Decisions:
- Own Swift module; expo-file-system 58 has no persistent bookmarks.
- Bookmarks in AsyncStorage per app; native resolves and balances access per call.
- Roadmap 6 S52/S53/S55 still open; AGENTS.md pointer unchanged (user asked to start 7).
- Text files only; binary/streaming left to S65a/S65c.

Files:
- .gitignore — root-only ios/ so module sources are tracked.
- modules/adhd-folders/* — native picker, bookmarks, contained file ops.
- src/folders.ts, src/folders-native.ts — grant rules, optional module.
- src/core.ts, permissions.ts, pack.ts, host-call.ts, store.ts, app/edit/[id].tsx — capability and permission wiring.
- sdk/host.d.ts, src/reference.ts, docs/SDK.md, ARCHITECTURE.md — API docs.
- tests/core.test.ts, src/testing.ts — regression and device checks.
- package.json, app.json, lock, docs logs, Roadmap-7.md — 0.57.0.
