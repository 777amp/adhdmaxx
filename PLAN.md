# Plan: 0.53.1 — Edit mode header overlap
1. [x] Pad edit mode by the header overlap; show the workspace name as title — src/arrange-grid.tsx, app/index.tsx.
Decisions: useHeaderHeight minus measured top (rejected: automatic content inset, breaks drag auto-scroll offsets).
Next: merge "Sort by name" and layout choice clearly in Workspace settings.
