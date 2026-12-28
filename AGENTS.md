# ADHDMaxx — Agent Instructions

Canonical instructions for Claude, Codex, Kilo and other coding agents. Agent-specific files must link to or import these rules instead of copying them.

## Mandatory Session Start
- Read this entire AGENTS.md through EOF; continue past tool preview limits.
- Read docs/CODEBASE_CONTEXT.md before broad source exploration. If missing or stale, regenerate with `python3 scripts/context.py` when available; otherwise use targeted searches.
- Use the index to locate files, symbols and imports; source remains authoritative.
- Read the active roadmap, docs/STATUS.md, PLAN.md and docs/ISSUES.md before implementation.
- Use the Expo skill when available for relevant Expo work.

## Objective
Develop a maintainable, iPhone-first Expo / React Native platform for independently installable micro-applications and executable scripts. Prioritize a stable, versioned SDK, reliable runtime, strict TypeScript, secure isolation, native capabilities, mobile UX and free-tier-compatible builds.


## Reuse Before Building (mandatory)
1. Inspect the current repository for an existing implementation.
2. Check native platform APIs, Expo libraries and existing installed tools.
3. Search official docs and maintained, licensed open-source alternatives when a new capability is needed.
4. Prefer using or adapting established implementations over starting from scratch; check license, attribution and security obligations before copying code.
5. Prefer thin integrations over reimplementing Git, package managers, native service supervisors, UI components, networking or CI tooling.
6. Do not add a framework, dependency, plugin architecture or abstraction without an immediate demonstrated need.

## Efficient Workflow
- Follow Mandatory Session Start; do not repeat unchanged context reads within a session.
- Complete 2–3 related checkpoints per batch in dependency order. Deliver cumulative patches only when explicitly requested.
- Use targeted file reads, symbol lookup and AST/LSP search before broad repository inspection.
- Read only documentation and source files relevant to the current batch.
- Inspect existing implementations and contracts before editing.
- Make the smallest cohesive change; avoid unrelated refactoring or speculative features.
- Use existing package scripts or Just recipes.
- Validate affected functionality before running broad checks.
- Diagnose failures before retrying; do not repeat identical failed actions. After one meaningfully different unsuccessful approach, record the issue and defer further investigation unless it blocks required work.
- Check official documentation against installed dependency versions.
- Record actual changes, validation evidence and unresolved limitations concisely.


## Issue Tracking (mandatory)

- This workflow is agent-owned: execute the issue CLI and maintain records yourself as part of development, investigation and delivery. Do not delegate routine issue-management commands or setup to the user. Escalate only genuine blockers and decisions requiring user authority.
- At batch start, read `docs/ISSUES.md` (compact generated index) and `docs/tools/DX.md`; use `npx --no-install tsx tools/dx.ts issues open` and search/show to inspect only relevant issue records.
- `docs/ISSUES.md` is the compact issue tracker/index, not the database. `docs/issues/ISSUE-XXXX.md` files are the canonical issue database. Each distinct issue has one permanent ID and one Markdown record with YAML frontmatter, following the schema and sections in `docs/tools/DX.md`.
- Claude and every implementing agent must create or update individual records as failures, regressions, environmental limitations or unresolved risks arise during each batch. Use the CLI new/update commands whenever available; preserve the same schema if direct Markdown editing is required. Never append detailed issues to the index, combine unrelated failures in one record, or defer routine issue logging to the user.
- Other investigating agents use the tracker to select specific issue IDs, then read and update those individual files. Preserve the original ID and history through investigation, resolution and recurrence.
- Search before creating; update the existing issue and dated history for recurrence, or reopen when previously resolved. Include actual failure, environment/version, reproduction, cause (or unknown), fix, prevention and verification. Keep distinct root causes separate.
- Investigating agents should select an individual outstanding issue by ID, read its record, reproduce and diagnose it, implement a scoped fix, and record the evidence and remaining risks. Use fix-proposed or blocked when validation cannot be performed; never claim uncompiled native code or device tests passed.
- Run a baseline before edits. Distinguish baseline failures, tool/sandbox problems and application defects. Promote verified recurring lessons to tooling or AGENTS.md, not unrelated roadmap work.
- The CLI regenerates the index on writes. Before delivery run `npx --no-install tsx tools/dx.ts issues index` and `npx --no-install tsx tools/dx.ts issues validate`; include changed issue files and index in patches. If CLI cannot run in the sandbox, preserve existing YAML schema and unique IDs in manual edits, record pending validation, and regenerate on a host with the dependencies.
- Preserve the archived legacy log; do not rewrite or delete issue history. Full command reference: [DX guide](docs/tools/DX.md).

## Platform, Performance and Security
- Expo / React Native / TypeScript, iPhone-first.
- Maintain and validate supported JavaScript, TypeScript, TSX and WebAssembly execution capabilities.
- No Python execution or downloaded native executables inside the application runtime. Python is permitted for development tooling and packaging.
- Prioritize runtime reliability, execution performance, UI responsiveness and resource efficiency.
- Scripts and micro-applications share SDK and runtime infrastructure while retaining distinct execution lifecycles.
- Use the lightest effective isolation strategy to prevent individual applications from freezing, crashing or destabilizing the host.
- Share runtime resources and host services where practical. Minimize memory duplication, initialization costs, serialization and bridge calls.
- Prefer asynchronous and off-thread execution for expensive operations where supported.
- Reuse runtime instances where beneficial without compromising application state or reliability.
- Benchmark significant runtime and architectural changes against existing implementations.
- Maintain practical permission enforcement, filesystem boundaries and credential protection without disproportionate performance overhead.
- Avoid unnecessary sandboxing, security abstractions and runtime duplication.
- Maintain clear boundaries between public SDK contracts, runtime implementations and native modules.
- Distinguish Expo Go, development build and production build capabilities.
- Distinguish JS-only changes from changes requiring native IPA rebuilds.
- Obtain approval before introducing native rebuild requirements, paid-account entitlements or significant dependencies.
- Preserve existing Expo credentials, Tailscale connections and development services.
- Never commit or expose credentials, private keys or personal infrastructure values.

## Repository Discipline
- No unused scaffolding, empty directories, redundant docs or speculative dependencies.
- Keep generated artifacts out of git except lockfiles and required tracked files. The generated docs/CODEBASE_CONTEXT.md is a permitted development-context artifact; regenerate after source changes when available.
- Keep one canonical AGENTS.md; specialized agent adapters should be lightweight.
- Update architectural docs only for actual decisions and boundaries.

## Delivery
Report affected files, actual checks, what remains untested and blockers. No invented successes.

## Active Roadmap
- Active roadmap: docs/Roadmaps/Roadmap-6.md (S51 approved, S54 dropped; get approval before later native changes)
- Read only the active roadmap during routine development.
- Do not load future or completed roadmaps unless a specific dependency requires it.
- docs/ROADMAP.md is a compact roadmap index, not an implementation plan.
- Update checkpoint statuses only when supported by implementation and validation evidence.
- Once all required checkpoints and acceptance criteria are satisfied, update the roadmap index, STATUS.md and the active roadmap pointer in AGENTS.md.
- Do not advance while required checkpoints remain incomplete or blocked.
- Preserve completed roadmaps as historical records.

## Patch Delivery
- Ship changes as adhdmaxx-X.Y.Z-patch.zip.
- Include changed files only, using repository-relative paths and a guarded apply.mjs. Place apply.mjs and files/ directly at the ZIP root (no wrapper directory). Resolve payload paths relative to apply.mjs and destination paths relative to the current Git repository root, so extraction outside the repository works. Verify the ZIP layout and apply workflow before delivery.
- Version-bump every patch: 0.x.0 when a new IPA is needed (native dependencies, config or entitlements), 0.x.y otherwise.
- Modify package.json, app.json and lockfiles through targeted changes; never ship wholesale replacements.
- PLAN.md contains only the current implementation batch, checkpoint IDs and acceptance criteria.
- Update docs/STATUS.md and docs/CHANGELOG.md every patch.
- Keep only the last 3 releases in docs/{CHANGELOG,STATUS,VALIDATION}.md; move older entries to corresponding files in docs/archive/.
- Read archived documentation only when required.
- Read docs/DESIGN.md before UI changes.
- Update architecture, validation, SDK documentation and public types when affected.
- Provide the exact apply, validation and cleanup command.
- Never deliver a complete project ZIP unless explicitly requested.

## Patch Command
- Provide one terminal command in a code block using the actual patch version.
- Command format:

  git pull --ff-only origin main && patch=adhdmaxx-X.Y.Z-patch.zip && stage=$(mktemp -d) && unzip -o "$patch" -d "$stage" && node "$stage/apply.mjs" && rm -rf -- "$stage" && npm test && npm run typecheck && rm -- "$patch" && giddy -y && git push origin main

- Before delivering a patch, test its application from external staging and run npm run check against the clean applied repository, without staged patch sources. Report pre-existing check failures separately.
- Run formatting fixes only against affected files.
- Report lint, formatting and Expo dependency warnings separately.
- Failing tests or type errors must prevent commit and push.
- Retain the patch ZIP until required validation passes.
- Do not provide a start command; the existing Expo service handles updates.

## Testing and User Feedback
- Terminal commands must be provided in code blocks.
- Report affected files, actual checks, untested functionality and blockers.
- Every patch updates RELEASE in src/testing.ts.
- Update Settings > Testing with relevant numbered device tests, expected results and buttons that generate required test resources.
- Device tests must not require hand-typed code or a computer.
- Test packages must have unique versioned names and stable identifiers.
- Never request a test without exact execution steps and expected results.
- Add automated regression tests for changed behavior.
- Record automated and physical-device validation separately.
- Selecting a file must not hide the code the user needs to edit.
- The editor is for code; application settings remain behind the gear beside Run.
- New host APIs must update sdk/host.d.ts and src/reference.ts.
- SDK changes must update public types, API documentation, compatibility information, examples and relevant tests.

## User Feedback Log
- Settings > Testing shows only the current patch's checks. A patch with nothing to test ships `CHECKS = []`; never carry old checks over.
- What’s New is its own sheet without boilerplate footer text; it links to Tests only when a check is `vital`.
- SDK work comes before scripts, since both share the SDK.
- Device behavior is assumed fine unless the user reports it broken. Ask for the exact information needed instead of holding work back.
- A patch must change something useful; do not ship a docs-only patch on its own.

## Architecture
- docs/ARCHITECTURE.md — Host, SDK, runtime and native module boundaries.
- sdk/host.d.ts — Public host API declarations.
- src/reference.ts — In-app SDK reference.
- src/testing.ts — Device diagnostics, fixtures and release validation.
- docs/DESIGN.md — UI conventions and interaction requirements.
- Read architecture documentation relevant to the affected component before changing its contracts.
- Keep architecture documentation synchronized with implemented behavior.