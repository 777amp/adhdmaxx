# Plan: 0.54.2 — Keep runs alive
1. [x] Do not stop on background; pause the 5 s and 10 s limits; restart if iOS drops the page.
- Rejected: real background execution (iOS suspends Expo Go).
- app/run/[id].tsx — lifecycle. src/testing.ts — two device checks.
- docs/CHANGELOG, STATUS, VALIDATION, ARCHITECTURE, versions — 0.54.2.
