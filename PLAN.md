# Plan: 0.55.13 — Roadmap 2 batch 2 (S13–S16)
Goal: finish Roadmap 2. Accept: scripts and apps installed, identified, executed, managed, tested independently.

Spec
- S13: launcher lists "Apps" then "Scripts" headings when a workspace has both; Add offers "New mini-app" and "New script".
- S14: result `{status: ok|error|cancelled|timeout, result, error, logs, ms}`; input = `host.run.input`; status line shows exit and time.
- S15: grant `scripts`; `host.run.call(name, input, {timeout, signal})`; depth 3, no cycles, 4 at once, 20 per run, 10 s default / 30 s max; runs in a hidden guest with the script's own grants; no dialogs.
- S16: `host.run.save(value)` / `host.run.saved` (100 KB, removed on uninstall; cleared when a script succeeds); suspend/resume = `appstate` event; termination has no callback.

Tasks
1. [x] S13 — app/index.tsx, src/workspaces.ts: headings by kind.
2. [x] S14 — src/script.ts, app/run/[id].tsx: outcome, exit lines.
3. [x] S15 — src/calls.tsx, src/host-call.ts, src/core.ts: permissioned script calls.
4. [x] S16 — src/store.ts, src/core.ts: run.save/saved, lifecycle contract in docs/SDK.md.

Decisions
- Headings, not filter chips: roadmap asks for separation; a chip hides one type.
- Grant, not a confirm per call: matches other permissions; per-call prompts make automation unusable.
- One 0.55.13 patch; device checks pending, so roadmap items stay [~].
