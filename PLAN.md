# Plan: 0.42.0 — Transition and design foundation (R00–R02)
Goal: archive roadmap v1, map references, one semantic colour system (Claude dark, system light).
Scope: docs, colour tokens. No new dependencies, SDK or storage changes.
Spec: `src/theme.ts` holds values; `src/ui.tsx` `color` resolves them; screens use `color` only.

## Tasks
1. [x] R00 archive v1; authorize replacement in AGENTS.md; reconcile unfinished v1 items.
2. [x] R01 screen inventory and reference map.
3. [x] R02 docs/DESIGN.md and tokens applied app-wide.
4. [x] Tests, Settings > Testing checks, docs, 0.42.0 patch.

## Decisions
- Light uses iOS system colours (rejected: keeping workspace alabaster; roadmap limits Claude to dark).
- Guest HTML `PAGE_CSS` unchanged (rejected: retheming; SDK-visible, belongs to R50).
- Roadmap says `references/`; the folder is `References/` and is left in place.

## Changes
- docs/archive/ROADMAP-v1.md, AGENTS.md, docs/POTENTIAL.md — R00.
- docs/DESIGN.md — R01/R02 map and rules.
- src/theme.ts, src/ui.tsx, src/launcher.tsx, src/workspace-style.ts, src/code-editor.tsx, src/render.tsx, app/{_layout,index,testing}.tsx — one colour system.
- biome.json — skip References/ (92 errors blocked `npm run check`).
- tests/design.test.ts, src/testing.ts, apply.mjs — tests, device checks, 0.42.0.

## Pending
Device review of 0.42.0 colours and 0.41.7 layouts (R10).
