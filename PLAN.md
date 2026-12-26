# Plan: 0.39.0. Applies on 0.37.0 or later (includes 0.38.x).
Goal: React, npm libraries (three.js) and editing app files from Files.
- [x] 1 JSX/TSX — src/compile.ts, src/pack.ts, src/core.ts
- [x] 2 npm imports — src/npm.ts, src/store.ts, app/run/[id].tsx
- [x] 3 folder sync — src/folder.ts, app/index.tsx
- [x] 4 testing page, test, docs
Decisions:
- esm.sh ESM converted on the phone; rejected: bundling on a computer.
- Folder sync by picker; rejected: exposing app storage in Files (needs own IPA, not Expo Go).
Unverified: everything on device; esm.sh output and picked-folder writes especially.
