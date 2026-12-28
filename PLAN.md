# Plan: 0.53.0 — Workspace arranging
1. [x] Edit mode with drag on the launcher — src/arrange-grid.tsx, src/drag.ts, app/index.tsx.
2. [x] Remove the order sheet; one "Workspace settings" entry.
Decisions: PanResponder (rejected: new gesture dependencies). Folders move as one tile.
Next: merge "Sort by name" and layout choice clearly in Workspace settings, from the user's feedback.
