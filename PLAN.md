# Plan: import regression fix (0.16.1)
Goal: fix file import failures from device testing. No roadmap advance.
Root causes (app/edit/[id].tsx, Add file > Import file):
- every file read with File.text(): a ZIP is not text, iOS "text encoding can't be determined".
- main.ts passed to checkFiles, which reserves it: "File not allowed".
Home Add > Import file already read .zip as bytes.
Spec: editor import of .zip creates a new app; main.js/main.ts replaces the main source after confirm; .wasm kept as base64, given to the guest as Uint8Array.
- [x] 1 src/pack.ts: byte-based import, strict UTF-8, .wasm, archive checks, messages
- [x] 2 editor, launcher, guest
- [x] 3 fixtures, regression tests
- [x] 4 docs, patch zip
Decisions:
- manifest.json stays required in ZIPs; rejected: guessing projects from loose files.
- base64 in library storage; rejected: separate binary store (that is E-05).
- D-12 not ticked: .wasm is an asset, no loader or limits added.
- no CRC check (fflate has none); entry sizes are compared instead.
Changes:
- src/pack.ts, byte-based import and checks, so nothing binary is decoded as text.
- app/edit/[id].tsx, routes ZIP/main/asset, the cause of both failures.
- app/index.tsx, src/core.ts, strict decode, guest .wasm bytes, messages.
- tests/, regressions and fixtures.
Unverified: real fflate/sucrase run, app typecheck, iOS bundle, iPhone. Roadmap stays on hold.
