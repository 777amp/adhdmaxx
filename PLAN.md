# Plan: 0.44.0 — Settings (R20–R22)
Goal: native grouped settings from References/Settings. No new dependencies; storage and SDK unchanged.

## Tasks
1. [x] R20 — src/ui.tsx `Section`/`Row`, app/settings.tsx.
2. [x] R21 — scope footers in app/workspace.tsx and app/edit/[id].tsx.
3. [x] R22 — confirmations in app/permissions.tsx and app/testing.tsx.
4. [x] Tests, device checks, docs.

## Decisions
- Reference rows such as packages or shell are not features (rejected).
- Keep action sheets for pickers (rejected: pushed pickers, more screens for 3–4 options).
