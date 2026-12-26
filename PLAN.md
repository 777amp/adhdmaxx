# Plan: 0.41.0. Applies on 0.37.0 or later (includes 0.38.x, 0.39.0).
Goal: editable icons and background, and an SDK to change them.
- [x] 1 emoji/symbol/photo icons — src/launcher.tsx, src/pick-image.ts
- [x] 2 background — src/launcher.tsx, app/index.tsx, app/workspace.tsx
- [x] 3 host.launcher + permission, manifest icon/color — src/launcher-sdk.ts, src/core.ts, src/pack.ts
- [x] 4 testing page, test, docs
Decisions:
- One permission for all launcher changes (rejected: per-field).
- Images are stored as data URIs; SDK images limited to 90 KB.
- 0.41.0: editor opens on Settings; Files is its own tab.
Unverified: typecheck, tests, device.
