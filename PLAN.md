# Plan: 0.60.6 (audit fixes, JS only)
1. [x] Editor: undo keeps typing separate from a preceding edit; outdent keeps the selection end (F-330525, F-bfd7c8).
2. [x] Console follows new output only while at the bottom (F-55cb30).
S66 (native) waits for the S68-B gate and approval.

## Acceptance
`npm test`, `npm run typecheck`; device checks in Settings > What to test.
