# Plan: 0.38.0 (launcher redesign). Applies on 0.37.0 (0.38.1 includes 0.38.0).
Goal: iPhone-style, customizable launcher without native action sheets.
- [x] 1 icon grid, folders, widgets — app/index.tsx, src/launcher.tsx, src/workspaces.ts
- [x] 2 workspace dropdown and popup menus — app/index.tsx, src/launcher.tsx
- [x] 3 app icon/color; workspace icon, shape, names, layout — app/workspace.tsx, src/core.ts
- [x] 4 testing page, test, docs, patch
Decisions:
- Folders reuse `app.folder`, so they are the same in every workspace.
- No new dependencies; reorder mode removed in 0.38.1 (rejected: drag and drop, needs native gesture libs).
- Home now defaults to icons; saved List workspaces switch from the dropdown.
Unverified: typecheck and device (no node_modules in the build sandbox).
