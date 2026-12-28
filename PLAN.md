# Plan: 0.55.15 — Roadmap 4 batch 2 (S33–S35)
Goal: runs clean up, stay bounded and recover. Accept: no orphaned or unbounded script; saved state is never stale.

1. [x] S33 — src/script.ts, src/calls.tsx: bounded call logs, no orphan calls, no photos/share from called scripts.
2. [x] S34 — app/run/[id].tsx: a reclaimed page says it restarted; views and subscriptions already released on leave.
3. [x] S35 — app/run/[id].tsx: an unawaited save no longer outlives success.

- Not possible here: capping WASM memory, or resuming JavaScript after iOS kills the process.
- Sandbox gap (R60, child-frame WebRTC) stays open.
Next: S36–S38.
