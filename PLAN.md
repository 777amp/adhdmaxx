# Plan: 0.55.12 — Roadmap 2 batch 1
Goal: scripts and micro-apps as two execution types on one runtime.
Accept: a script returns a result and is torn down; packages without `type` behave as before.
1. [x] S10 — `kind: script | app` (app is the default).
2. [x] S11 — manifest "type": import, export, update, rollback, schema.
3. [x] S12 — script: no screen or events, ends when main returns, console always available.
- Rejected guessing the type from code: would change existing apps.
- Rejected a second runtime for scripts: the roadmap shares it.
Next: S13, S14.
