# Plan: 0.55.8 — Roadmap 3 batch 4
Goal: consistent UI APIs (dialogs, accessibility, theming).
Accept: dialogs resolve from both host and tests; cannot trap the user; old UI trees unchanged.
1. [x] S24 — src/dialogs.ts, core.ts, app/run/[id].tsx — host.ui.alert/confirm/choose/prompt/announce, button `label`, `--host-warn`.
- Rejected custom modal components: native alerts and action sheets already exist.
- Rejected queueing dialogs: one at a time (`limit`), max 5 back to back.
Next: S25 (execution, lifecycle, events APIs).
