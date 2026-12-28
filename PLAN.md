# Plan: 0.55.10 — Roadmap 3 batch 6
Goal: consistent JS/TS, module loading and WASM interop.
Accept: `import()` works in .js and .ts; WASM with imports loads; old scripts unchanged.
1. [x] S26 — src/compile.ts, core.ts — `import()` compiled like `import`, host.wasm(path, imports).
- Rejected native ES modules: the guest CSP and packaged files need CommonJS.
- Rejected pinning more npm packages: authors pin with name@version.
Next: S27 (permissions).
