# Plan: 0.55.5 — Roadmap 3 batch 1
Goal: one error contract for the SDK. Scripts wait until the SDK is consolidated.
Accept: every rejected host call has a code; messages unchanged; typed and documented.
1. [x] src/errors.ts and throw sites — five codes.
2. [x] src/core.ts, app/run/[id].tsx — code reaches the guest.
3. [~] S21 — sdk/host.d.ts, docs — errors done, launcher return types fixed; other return values still to align.
- Rejected matching on message text: breaks when wording changes.
Next: S20, S22 (storage and fs), S28.
