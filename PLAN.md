# Plan: 0.35.0 (I-08 to I-10). Applies on 0.34.0.
Goal/scope: reusable code, components and starting points.
- [x] 1 I-08 sdk/store, sdk/format — src/sdk-modules.ts, src/core.ts.
- [x] 2 I-09 sdk/ui — src/sdk-modules.ts, sdk/modules.d.ts, src/reference.ts.
- [x] 3 I-10 templates — src/templates.ts, app/index.tsx.
- [x] 4 Testing page, tests, docs, patch.
Decisions:
- modules are built into the host; rejected: user-installable module packages (not needed yet).
- components are builders over the existing UI schema; rejected: new native components.
- built-in templates start with storage allowed; imports still never do.
Next: I-12.
