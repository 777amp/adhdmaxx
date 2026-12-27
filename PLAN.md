# Plan: 0.47.0 — Test hints, R43, R50
Goal: test steps visible on the screen being tested; host-API autocomplete; consistent mini-app theme. No new dependencies.

## Tasks
1. [x] Floating hint bar: src/hint.ts, src/hint-bar.tsx, app/_layout.tsx, app/testing.tsx.
2. [x] R43: src/complete.ts, src/code-editor.tsx.
3. [x] R50: src/core.ts PAGE_CSS uses the app's dark palette and tint.
4. [x] Tests, testing.ts, docs, apply.mjs, zip.

## Decisions
- One draggable overlay reusing each check's steps (rejected: per-screen hint data).
- R43: complete `host.` calls from reference.ts (rejected: full autocomplete engine, needs a web editor).
- R43: no live static analysis (rejected: Sucrase misses errors, a parser is a new dependency, eval in the host breaks isolation).

## Changes
- src/hint.ts, src/hint-bar.tsx — overlay uses FullWindowOverlay so it covers sheets.
- src/complete.ts, src/code-editor.tsx — suggestion row above the toolbar.
- src/core.ts — guest dark palette matches src/theme.ts.
- src/testing.ts, tests/core.test.ts, docs — 0.47.0.
- Open: R50 device audit of React/TSX, keyboard and fullscreen.
