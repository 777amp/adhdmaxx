# Plan: 0.34.0 (I-05 to I-07). Applies on 0.33.0.
Goal/scope: manage installed packages.
- [x] 1 I-06 identity and update — src/core.ts, src/pack.ts, src/install.ts, src/install-flow.ts, app/edit/[id].tsx.
- [x] 2 I-05 deactivate — app/index.tsx, app/run/[id].tsx, src/ui.tsx.
- [x] 3 I-07 rollback, uninstall — src/install.ts, app/index.tsx.
- [x] 4 Testing page (app/testing.tsx, src/testing.ts), tests, docs, patch.
Decisions:
- one previous release kept; rejected: history (grows the library).
- rollback keeps data; rejected: data snapshots.
- updates keep permissions, shown in the prompt; rejected: resetting them every update.
- update keeps the user's name, folder and tags.
Next: I-08 to I-10, I-12.
