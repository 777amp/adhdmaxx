# Plan: 0.54.0 — Permissions at install, quiet run screen
1. [x] Install/update sheet: Allow switches for asked permissions and hosts.
2. [x] Update/rollback removes permissions the release no longer asks for.
3. [x] Run screen: console only in development mode; top bar only when Top bar is on.
4. [x] Remove bypass warning, "no permissions" and "not verified" lines.
5. [x] Testing checks, tests, docs, patch zip.
Decisions:
- Two-finger tap still reveals the bar (only way to reach Stop/gear when it is off).
- Stopped or uncompilable app without dev mode shows Restart/Close, not a blank screen.
- Manual grants the package never declared survive updates.
- "Checksums verified" stays: it is compared against the manifest list.
Files:
- src/permissions.ts, src/install.ts, src/install-flow.ts, app/install.tsx — Allow switches; grants removed with dropped needs.
- src/core.ts, src/pack.ts — needs stored and exported; warning removed.
- app/index.tsx — notifications cancelled when an update or rollback removes them.
- src/layout.ts, app/run/[id].tsx — console and bar follow their switches.
- app/edit/[id].tsx — warning removed.
- tests/core.test.ts, src/testing.ts, docs/*, versions — 0.54.0.
