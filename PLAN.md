# Plan: 0.30.0 (G-08 file explorer; G-10 error locations and log filtering). Applies on 0.29.0.
- [x] 1 folder tree, rename, move, duplicate
- [x] 2 tappable errors, lines for required files, console filters
- [x] 3 Testing page, tests, docs, patch
Decisions:
- G-09 skipped by request.
- the explorer collapses to the open file; rejected: an always-open list (pushes the code down).
- renaming does not rewrite require() paths; rejected: editing code automatically.
Next: G-09.
