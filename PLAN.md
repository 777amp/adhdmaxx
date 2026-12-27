# Plan: 0.48.0 — R50 code audit, R51 examples
Goal: example packages that install without host changes; fewer device checks. No new dependencies.

## Tasks
1. [x] R51 — src/examples.ts: TS kit (component, WASM, UI, storage, net) and HTML page.
2. [x] R50 — code audit of TSX/HTML/native presentation, keyboard, fullscreen: no further change found; device check pending.
3. [x] One device check; tests; docs; apply.mjs; zip.

## Decisions
- Examples are built into zips from one module (rejected: folders, Metro cannot bundle them as text).
- Only the current patch's checks stay (rejected: growing list).
- Next: 0.49.0 = R52 (SDK gaps) and R60 (isolation, permissions, integrity, limits).
