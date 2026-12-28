# ADHDMaxx — Agent Instructions

Canonical instructions for Claude, Codex, Kilo and other coding agents. Agent-specific files must link to or import these rules instead of copying them.

## Session Start
- Read AGENTS.md through EOF once. For roadmap work, read PLAN.md, docs/STATUS.md and the relevant checkpoint section; for explicit fixes, skip unrelated roadmap documents.
- Search docs/CODEBASE_CONTEXT.md or source for relevant symbols; never require a full index read or routine regeneration in the sandbox. Source is authoritative.
- Load only task-relevant skills and documentation (including the Expo skill for relevant Expo work).

## Objective
Develop a maintainable, iPhone-first Expo / React Native platform for independently installable micro-applications and executable scripts. Prioritize a stable, versioned SDK, reliable runtime, strict TypeScript, secure isolation, native capabilities, mobile UX and free-tier-compatible builds.


## Reuse Before Building
- Prefer existing implementations, native APIs and installed libraries. For new capabilities, consult relevant official documentation and maintained licensed alternatives; respect license, attribution and security obligations.
- Avoid new dependencies, frameworks and abstractions without demonstrated need.

## Efficient Workflow
- Complete 2–3 related checkpoints per requested roadmap batch in dependency order. Deliver cumulative patches only when explicitly requested.
- Use targeted reads and symbol searches; batch independent reads. Implement once sufficient evidence exists; avoid unrelated investigation and speculative refactoring.
- After one meaningfully different unsuccessful approach, record the limitation and continue independent assigned work unless blocked.
- Use existing package scripts or Just recipes; validate changed behavior, not unrelated functionality.

## Platform, Performance and Security
- Expo / React Native / TypeScript, iPhone-first; preserve JavaScript, TypeScript, TSX and WebAssembly execution. No Python execution or downloaded native executables inside the application runtime. Python is permitted for development tooling and packaging.
- Share SDK/runtime infrastructure while retaining distinct script and micro-app lifecycles. Preserve public SDK, runtime and native boundaries; see docs/ARCHITECTURE.md.
- Prioritize responsiveness, reliability and resource efficiency; use practical isolation, permissions, filesystem boundaries and credential protection. Prefer shared resources and asynchronous/off-thread expensive work where supported.
- Distinguish Expo Go, development and production builds, and JS-only versus native IPA changes. Obtain approval before introducing native rebuild requirements, paid-account entitlements or significant dependencies.
- Preserve existing Expo credentials, Tailscale connections and development services. Never commit or expose credentials, private keys or personal infrastructure values.

## Repository Discipline and Roadmap
- Keep one canonical AGENTS.md; avoid unused scaffolding, redundant docs and speculative dependencies. Keep generated artifacts out of Git except lockfiles and required tracked files, including docs/CODEBASE_CONTEXT.md; regenerate the index on the development host when needed.
- PLAN.md identifies the current batch; docs/ROADMAP.md records roadmap progression and gates. Do not bypass required gates or infer approval for later native changes. S51 approved; S54 dropped.
- Update checkpoint statuses only with evidence; preserve completed roadmaps. Read historical or future roadmaps only for a specific dependency.

## Patch Delivery
- Ship changes as adhdmaxx-X.Y.Z-patch.zip.
- Include changed files only, using repository-relative paths and a guarded apply.mjs. Place apply.mjs and files/ directly at the ZIP root (no wrapper directory). Resolve payload paths relative to apply.mjs and destination paths relative to the current Git repository root, so extraction outside the repository works. Verify the ZIP layout and apply workflow before delivery.
- Version-bump every patch: 0.x.0 when a new IPA is needed (native dependencies, config or entitlements), 0.x.y otherwise.
- Modify package.json, app.json and lockfiles through targeted changes; never ship wholesale replacements.
- PLAN.md contains only the current implementation batch, checkpoint IDs and acceptance criteria.
- Update docs/STATUS.md and docs/CHANGELOG.md every patch.
- Keep only the last 3 releases in docs/{CHANGELOG,STATUS,VALIDATION}.md; move older entries to corresponding files in docs/archive/.
- Read archived documentation only when required.
- Read docs/DESIGN.md before UI changes; preserve editor visibility and settings behind the gear beside Run.
- Update architecture, validation, SDK documentation and public types when affected.
- Provide the exact apply, validation and cleanup command.
- Never deliver a complete project ZIP unless explicitly requested.

## Patch Command
- Provide one terminal command in a code block using the actual patch version.
- Command format:

  git pull --ff-only origin main && patch=adhdmaxx-X.Y.Z-patch.zip && stage=$(mktemp -d) && unzip -o "$patch" -d "$stage" && node "$stage/apply.mjs" && rm -rf -- "$stage" && npm test && npm run typecheck && rm -- "$patch" && giddy -y && git push origin main

- Verify ZIP layout and external-staging application. Run focused checks with available dependencies; defer full checks to Jericho when sandbox resources are limited. Full host check: `npm run check`. Do not install dependencies solely for optional sandbox validation. Format only affected files; report actual checks, pre-existing failures, warnings, untested functionality and blockers separately.
- Failing tests or type errors must prevent commit and push.
- Retain the patch ZIP until required validation passes.
- Do not provide a start command; the existing Expo service handles updates.

## Testing and SDK
- Complaint (2026-12-28): the SQL migration fix check was dropped before Jericho confirmed it. Keep a fix's device check in every patch until Jericho confirms it.
- Every patch updates RELEASE in src/testing.ts; follow the device-test and feedback contract in docs/TESTING-GUIDE.md. Add focused regression tests for changed behavior and distinguish automated from physical-device validation.
- New host APIs must update sdk/host.d.ts and src/reference.ts. SDK changes must update public types, API documentation, compatibility information, examples and relevant tests. SDK work comes before scripts.
- A patch must change something useful; do not ship a docs-only patch on its own. All terminal commands must appear in code blocks.

## Architecture
- docs/ARCHITECTURE.md — Host, SDK, runtime and native module boundaries.
- sdk/host.d.ts — Public host API declarations.
- src/reference.ts — In-app SDK reference.
- src/testing.ts — Device diagnostics, fixtures and release validation.
- docs/DESIGN.md — UI conventions and interaction requirements.
- Read architecture documentation relevant to the affected component before changing its contracts.
- Keep architecture documentation synchronized with implemented behavior.