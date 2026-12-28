# Plan: 0.55.9 — Roadmap 3 batch 5
Goal: consistent execution, progress, inter-script and logging APIs.
Accept: a script can show progress and hand input to another after the user confirms; old scripts unchanged.
1. [x] S25 — src/run-sdk.ts, core.ts, app/run/[id].tsx — host.run.progress/open/input, console.info/debug.
- Rejected return values from the opened app: needs two live guests.
- Rejected an on('stop') event: the WebView unmounts before cleanup could run.
- Rejected passing input in the URL: a deep link could inject it.
Next: S26 (JS, TS, modules, WASM).
