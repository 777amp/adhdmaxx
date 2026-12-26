# Plan: 0.17.0
Goal: user feedback (test screen, editor gear, visible code, AGENTS.md) and D-12. Applies on 0.16.1.
- [x] 1 Settings > Testing: app/testing.tsx, src/testing.ts
- [x] 2 editor: gear beside Run; .wasm keeps code visible
- [x] 3 host.wasm (src/core.ts), test, docs, AGENTS.md
- [~] 4 device checks pending
Decisions:
- gear toggles the editor view; rejected: new route (duplicate state).
- no WASM imports or memory cap yet; D-12 stays partial.
Next: E-04, E-05.
