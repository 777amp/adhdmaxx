# ADHDMaxx — Product Roadmap v2

Baseline: 0.41.7 workspace patch (implementation reported; device validation pending). Goal: a polished, extensible iPhone-first Scriptable replacement with independently installable mini-apps.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and device validation separately. Complete 2–3 related checkpoints per batch, in order unless a dependency justifies otherwise.

## 0 — Transition and design foundation
- [x] R00 Archive the previous `docs/ROADMAP.md` verbatim in `docs/archive/ROADMAP-v1.md`; explicitly update AGENTS.md to authorize this one-time replacement and retain the new roadmap thereafter.
- [x] R01 Inventory current screens and inspect all images in `references/`, including workspace, settings, updates and terminal. Map each reference to its target screen; flag missing or ambiguous references.
- [x] R02 Establish `docs/DESIGN.md`: Apple-native interactions, system typography, SF Symbols, semantic colours, spacing, accessibility and reusable components. Claude influences dark colours only; preserve light/system appearance and customization.

## 1 — Workspace and launcher
- [~] R10 Validate 0.41.7 classic grid, compact grid, grouped list, compact list and wide tiles on iPhone; fix regressions before expanding.
- [ ] R11 Refine workspace switching, search, folders, pinned apps, empty states and contextual actions against references.
- [ ] R12 Refine workspace editing: reorder, membership, appearance preview, icon shape/size/labels, wallpaper and layout persistence; preserve existing configurations.
- [ ] R13 Evaluate direct drag-and-drop and optional dock after core layouts are accepted; implement only if useful and Expo-compatible.

## 2 — Settings and navigation
- [ ] R20 Redesign global settings from supplied references: compact native grouped rows, clear hierarchy, appropriate controls and navigation.
- [ ] R21 Redesign workspace and individual mini-app settings; retain every existing option and distinguish their scopes.
- [ ] R22 Refine permissions, appearance, editor preferences, SDK reference and testing entry points; ensure destructive actions require confirmation.

## 3 — Updates and package management
- [ ] R30 Inspect update references and existing update flow; distinguish host releases from mini-app package updates.
- [ ] R31 Redesign applicable update screens: version, changelog, availability, progress, failure/retry and completion states; do not imply Expo Go can install native updates.
- [ ] R32 Refine import/install/update/rollback/uninstall UX; verify stable identity, permissions, integrity and data preservation.

## 4 — Terminal, console and editor
- [ ] R40 Inspect terminal reference; redesign the existing runtime console with compact monospaced output, status, filtering, search, copy and clear. Do not introduce a native shell merely to imitate its appearance.
- [ ] R41 Refine run/stop/restart, errors, source jumps, keyboard and safe-area behavior.
- [ ] R42 Refine file explorer and code editor navigation, save behavior, undo/redo and SDK reference access.
- [ ] R43 Evaluate lightweight autocomplete and static analysis using maintained compatible libraries; implement only justified improvements.

## 5 — Mini-app experience and SDK
- [ ] R50 Audit native, HTML and React/TSX mini-app presentation for theme, navigation, keyboard, accessibility and fullscreen consistency; preserve existing contracts.
- [ ] R51 Build independent example packages covering JS/TS, WASM, native UI, HTML, storage, networking and reusable components; install without host changes.
- [ ] R52 Use examples to identify real SDK gaps; prioritize demonstrated needs, update types/reference/docs and test backward compatibility for any SDK changes.

## 6 — Reliability and release
- [ ] R60 Validate runtime isolation, permission enforcement, package integrity and resource limits; document unresolved limitations.
- [ ] R61 Measure startup, launch latency and memory; fix measured bottlenecks and lifecycle defects.
- [ ] R62 Complete physical iPhone UX, accessibility and persistence regression checks; complete SDK and user documentation.
- [ ] R63 Prepare standalone iOS build and SideStore installation; validate JS/TS/WASM, native capabilities and data across upgrades; retain Expo Go compatibility where practical.
- [ ] R64 Publish a stable baseline after validation.

## Scope and delivery rules
- Product roadmap only. Shared developer tooling belongs in DX; engineering plugins belong in agents.
- Existing functionality is a regression baseline, not a reason to rebuild. Reconcile unfinished v1 items against current code and carry genuine gaps into this roadmap or POTENTIAL.md with original IDs and rationale.
- References guide appearance, not permission to invent features. Do not copy branding or sacrifice accessibility for density. Use Expo Go-compatible components first; obtain approval for native rebuild requirements or new dependencies with significant impact.
- Each batch: read AGENTS.md, STATUS.md, ROADMAP.md, DESIGN.md (if present), relevant references and affected code. Update PLAN.md with checkpoint IDs and acceptance criteria. Implement, validate, refine, document.
- Run relevant tests, `npm test` and `npm run check` when available; report actual results. Add regression tests and update Settings > Testing (`src/testing.ts`, RELEASE, fixtures and exact device steps). Never claim unperformed checks.
- Update roadmap, STATUS and CHANGELOG; update VALIDATION, ARCHITECTURE and POTENTIAL as applicable. Version bump every patch; deliver changed files only with repo-relative paths and guarded apply.mjs. No whole project ZIP or wholesale package manifest/lockfile replacement. Provide exact apply/check/cleanup command. Do not alter Expo service or credentials.
