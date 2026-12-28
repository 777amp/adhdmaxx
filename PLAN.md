# Plan: 0.55.17 — Roadmap 5 batch 1 (S40–S42)
Goal: every public capability listed, tested and reproducible. Accept: a new method without a test or matrix row fails CI.

1. [x] S40 — docs/SDK.md: capability matrix, checked by test.
2. [x] S41 — tests/core.test.ts: reachability, permission gate, error codes, cancellation, recovery. Fixed: missing .wasm had no code.
3. [x] S42 — src/testing.ts, tests: TS, folder index, JSON, WASM (device) and TSX (stubbed React).

- Fixtures live in the device check so one copy serves both.
- Active roadmap pointer stays on 4 until S38 has phone numbers.
Next: S43–S45.
