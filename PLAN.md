# Plan: 0.37.0 (overhaul). Applies on 0.35.0 or later.
- [x] 1 full-screen run screen, per-app Development mode and Top bar — app/run/[id].tsx, app/edit/[id].tsx, src/layout.ts, src/core.ts.
- [x] 2 two-finger tap and failure reveal Exit; swipe back still works.
- [x] 3 Testing page, tests, docs, patch.
Decisions:
- Run from the editor always shows the development view.
- New script and WASM test start in Development mode (they only print).
- apps with their own navigation keep their title and back bar.
- two fingers, not three; rejected: a floating button (parent chrome).
Next: more overhaul items before J-05.
