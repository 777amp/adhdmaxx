# Plan: 0.36.0 (overhaul). Applies on 0.35.1.
- [x] 1 user-made templates; built-ins moved to examples/ — src/core.ts, app/index.tsx; src/templates.ts deleted.
- [x] 2 row text centered (wrapped rows need alignContent) — src/ui.tsx.
Decisions:
- templates copy code and files, never data or permissions.
- sdk/* modules stay built in: library code, not content.
Next: collect more overhaul items before J-05 documentation.
0.36.1: cumulative patch from 0.35.0, because 0.35.1 was not applied.
