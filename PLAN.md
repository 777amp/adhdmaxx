# Plan: batches 11-12 (0.12.0)
Goal: finish section C. Applies on 0.10.0.
Spec: package = zip of manifest.json {manifest:1,name,entry,folder?,tags?} + main.js + .js/.json/.html/.css files; 50 files, 500 KB unpacked.
- [x] 1 C-08, C-09: src/pack.ts, src/core.ts, edit/[id].tsx (ZIP validation, file list)
- [x] 2 C-10, C-11, C-12: index.tsx, core.ts, tests (folders, tags, filter, assets, export)
Decisions:
- fflate; rejected: own ZIP code.
- CSS/HTML injected before main.js, all assets in host.files; extra .js not executed (D-09); rejected: ad hoc require.
- One folder per app plus tags as collections; rejected: nested folders.
Next: batch 13, D-05 lifecycle, D-06 structured results.
