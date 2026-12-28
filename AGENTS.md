# ADHDMaxx — Agent Instructions

Canonical instructions for Claude, Codex, Kilo and other coding agents. Agent-specific files must link to or import these rules instead of copying them.

## Objective
Develop a small, maintainable Expo / React Native mini-app host for iPhone. Prioritize reliable live development, strict TypeScript, mobile UX, secure isolation and free-tier-compatible builds.

## Reuse Before Building (mandatory)
1. Inspect the current repository for an existing implementation.
2. Check native platform APIs, Expo libraries and existing installed tools.
3. Search official docs and maintained, licensed open-source alternatives when a new capability is needed.
4. Prefer using or adapting established implementations over starting from scratch; check license, attribution and security obligations before copying code.
5. Prefer thin integrations over reimplementing Git, package managers, native service supervisors, UI components, networking or CI tooling.
6. Do not add a framework, dependency, plugin architecture or abstraction without an immediate demonstrated need.

## Efficient Workflow
- Understand affected modules and contracts before editing. Use targeted file reads, symbol lookup and AST/LSP search first.
- Make the smallest cohesive change; avoid unrelated refactoring or hypothetical features.
- Use package scripts or Just recipes instead of inventing repeated shell command sequences.
- Validate changed functionality before running broad checks. Never claim checks or device testing that did not occur.
- Diagnose each failure before retrying; avoid repeating an identical failed action.
- Check official documentation against the installed Expo SDK rather than guessing.
- Record actual changes, validation evidence and unresolved limitations concisely.

## Platform and Security
- Expo / React Native / TypeScript, iPhone-first.
- JS, TypeScript and WebAssembly are planned. No Python execution or downloaded native binaries.
- Imported mini-app code must eventually run in a restricted guest runtime; host access requires explicit, narrow permissions.
- Avoid Apple paid-account entitlements and unnecessary native extensions unless explicitly approved.
- Distinguish JS-only changes from changes requiring native IPA rebuild.
- Preserve the user's existing Expo token, Tailscale connections and development service arrangements. Do not replace host settings without a concrete need.
- Never commit credentials, private keys or personal infrastructure values; never echo secret values.

## Repository Discipline
- No unused scaffolding, empty directories, redundant docs or speculative dependencies.
- Keep generated artifacts out of git except lockfiles and required tracked files.
- Keep one canonical AGENTS.md; specialized agent adapters should be lightweight.
- Update architectural docs only for actual decisions and boundaries.

## Delivery
Report affected files, actual checks, what remains untested and blockers. No invented successes.

## Delivery Docs
Follow docs/ROADMAP.md in order, 2–3 items per batch; update docs/{STATUS,VALIDATION,ARCHITECTURE,CHANGELOG,POTENTIAL}.md and give exact device test steps.

## Patch Delivery
- Before any work, read docs/STATUS.md and docs/ROADMAP.md.
- Keep only the last 3 releases in docs/{CHANGELOG,STATUS,VALIDATION}.md; in the same patch move older entries to the file of the same name in docs/archive/. Read the archive only when needed.
- Ship changes as adhdmaxx-X.Y.Z-patch.zip: changed files only, repo-relative paths, with exact unzip, apply and check commands.
- Version-bump every change. Never ship package.json, the lockfile or app.json whole.
- docs/ROADMAP.md (v2) is the permanent master roadmap. Its one-time replacement of v1 (archived in docs/archive/ROADMAP-v1.md) was authorized; from now on only tick supported items or append.
- Read docs/DESIGN.md before any UI change.
- PLAN.md holds only the current batch. Update docs/STATUS.md and docs/CHANGELOG.md in every patch.

## Patch Command
- Give one line in a code block, with the real version: `git pull origin main && unzip -o adhdmaxx-X.Y.Z-patch.zip && node apply.mjs && rm apply.mjs adhdmaxx-X.Y.Z-patch.zip && { npx biome check --write .; npm run lint; CI=1 npx expo install --check; true; } && npm test && npm run typecheck && giddy -y && git push origin main`
- Lint, format and Expo version warnings never stop the line; failing tests or type errors do. Run `npm run check` with `apply.mjs` present before delivering.
- No start command: an Expo service picks up updates.

## User Feedback (mandatory)
- Terminal one-liners go in a code block.
- Every patch updates Settings > Testing (`src/testing.ts`): numbered steps, what a pass looks like, and buttons that create every resource. No hand-typed or pasted code, no computer needed.
- Never ask for a test without its exact steps. A file that does nothing until code loads it must come with that code.
- Test apps have unique, versioned names and fixed ids; never make the user find one among duplicates.
- Selecting a file must not hide the code the user needs to edit.
- Editor screen is for code; app settings sit behind the gear beside Run.
- Bump `RELEASE` in `src/testing.ts` every patch; the Testing screen opens once per release.
- New host calls go into `sdk/host.d.ts` and `src/reference.ts`.
- Change the tests page with the tests for the new functionality you create.
- If updating the SDK, add the new SDK information