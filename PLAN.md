# Plan: 0.46.0 — Updates and console (R30–R32, R40–R42)
Goal: reviewed installs and a better console/editor. No new dependencies.

## Tasks
1. [x] R30–R32 — app/install.tsx, src/install*.ts, manifest `changelog`, rollback confirm.
2. [x] R40–R41 — src/console.tsx, app/run/[id].tsx.
3. [x] R42 — app/edit/[id].tsx, app/reference.tsx.
4. [x] Tests, device checks, docs.

## Decisions
- One zip and one version for both batches.
- `changelog` is optional and ignored if not text (rejected: rejecting older packages).
- Console stays docked so the app remains visible (rejected: modal sheet).
- No remote update check (rejected: would need a distribution source).
