# Plan: batches 13-14 (0.14.0)
Goal: D-05 to D-09. Applies on 0.12.0.
- [x] 1 D-05, D-06: run/[id].tsx, core.ts (stop on leave/background, stale replies dropped, return values, error name/file)
- [x] 2 D-07, D-08, D-09: heartbeat watchdog, WebView lockdown, require() for .js/.json
Decisions:
- CommonJS in the guest; rejected: bundler or ES modules (revisit with D-10).
- 1 s ping, 5 s silence stops; rejected: fixed total run time (kills UI apps).
- D-08 stays partial: global removal is best-effort, not a sandbox.
- No line numbers for module errors (file name only).
Next: batch 15, D-10 TypeScript, D-11 WASM experiment.
