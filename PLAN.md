# Plan: 0.33.0 (I-04, I-11). Applies on 0.32.0.
Goal/scope: nothing broken or damaged installs.
- [x] 1 I-11 checksums on export, verify on import — src/integrity.ts, src/pack.ts, src/core.ts.
- [x] 2 I-04 validate, summarize, confirm — src/install.ts, app/index.tsx, app/edit/[id].tsx, src/ui.tsx.
- [x] 3 Testing page, tests, docs, patch.
Decisions:
- packages without checksums still install, labelled; rejected: refusing them (breaks hand-made and old exports).
- checksums, not signatures; rejected: signing (no key distribution).
- .js/.ts files stay unprompted drafts.
- @noble/hashes; rejected: expo-crypto (async, not usable in node tests).
Next: I-05 to I-07.
