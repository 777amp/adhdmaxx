# Plan: 0.32.0 (H-09, H-10, I-03). Applies on 0.31.0.
Goal/scope: finish section H; packages declare version and required host API.
Spec: repair stored workspaces on read; export/import one workspace as .json; manifest `version` (x.y.z) and `sdk` (host API number).
- [x] 1 H-09 persistence repair
- [x] 2 H-10 workspace export/import
- [x] 3 I-03 package version/SDK check
- [x] 4 Testing page, tests, docs, patch
Decisions:
- workspace files reference apps by id then name; rejected: bundling app code (that is I-04).
- import always adds a new workspace; rejected: overwriting.
- newer `sdk` is refused at import; rejected: import then fail at run.
Next: I-04, I-11.

Files:
- src/workspaces.ts, src/store.ts — repair on read, export/import.
- app/workspace.tsx, app/index.tsx — export and import actions.
- src/core.ts, src/pack.ts, app/edit/[id].tsx — version/sdk.
- src/testing.ts, app/testing.tsx — checks, save-test-file button.
- tsconfig.json — allow .ts import (pack.ts imports core.ts for node tests).
