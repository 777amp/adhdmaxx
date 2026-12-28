# Plan: 0.55.7 — Roadmap 3 batch 3
Goal: consistent networking.
Accept: requests can be cancelled and timed; failures have codes; old calls unchanged.
1. [x] S23 — src/net.ts, core.ts, app/run/[id].tsx — signal, timeout, json(), codes.
- Rejected auth helpers: headers cover it. Rejected an online/offline API: needs a new dependency; `network` code instead.
Next: S24 (UI APIs).
