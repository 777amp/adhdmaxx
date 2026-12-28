# Plan: 0.55.6 — Roadmap 3 batch 2
Goal: consistent persistence APIs.
Accept: each store can read, write, list and remove; old calls unchanged except secrets.remove returning a boolean.
1. [x] S22 — src/fs.ts, store.ts, secrets.ts, core.ts — storage remove/keys, secrets list.
2. [x] S21 — removes return a boolean, writes null.
- No separate preferences API: storage covers it.
- Rejected renaming fs.list: breaks existing apps.
Next: S23 (network and cancellation).
