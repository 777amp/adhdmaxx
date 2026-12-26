# Plan: batches 15-16 (0.16.0)
Goal: D-10, D-11. Applies on 0.14.0.
- [x] 1 D-10: src/compile.ts, TypeScript switch, .ts files and packages
- [~] 2 D-11: WASM sample (Add, WASM test); passes in Node, iPhone result pending
Decisions:
- sucrase on the host; rejected: typescript compiler (size), in-guest transpile (CSP, weight).
- No type checking; import/export become require.
- No .wasm files until D-12.
Next: batch 17, D-12 if the iPhone test passes, else E-04, E-05.
