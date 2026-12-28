# Plan: 0.55.14 — Roadmap 4 batch 1 (S30–S32)
Goal: predictable JS, TS/TSX and WASM execution. Accept: errors name the right file and line; console shows real values.

1. [x] S30 — src/core.ts, src/npm.ts: console values, folder index modules, "not found" names the importer.
2. [x] S31 — src/compile.ts: main syntax errors get a line; a failed .tsx reports the first error. Types are stripped, not checked.
3. [x] S32 — src/core.ts: wasm errors name the file; leading ./ accepted.

- Rejected memory caps for wasm here: belongs to S33.
- Roadmap 2 closed: device behaviour assumed fine unless reported broken (AGENTS.md).
Next: S33–S35.
