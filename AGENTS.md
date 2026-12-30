ADHDMaxx — Agent Instructions

Canonical rules for all coding agents. Agent-specific instruction files must reference these rules rather than duplicate them. Repository rules override generic skills.

Objective

Maintain an iPhone-first Expo / React Native / TypeScript platform for independently installable micro-apps and executable scripts. Prioritize SDK stability, runtime reliability, strict typing, native capabilities, mobile UX and free-tier-compatible builds.

Workflow

* Read AGENTS.md once per session.
* For roadmap work, read PLAN.md, docs/STATUS.md and relevant checkpoint sections. Skip unrelated documentation for explicit fixes.
* Search source and docs/CODEBASE_CONTEXT.md by relevant symbols. Source is authoritative; avoid full index reads and routine regeneration.
* Load only relevant skills, including the Expo skill for applicable work.
* Batch independent reads. Implement once sufficient evidence exists.
* Complete 2–3 related checkpoints per requested roadmap batch, in dependency order. Every patch must install over the last version Jericho confirmed applying and over every version delivered since.
* After one meaningfully different unsuccessful approach, record the limitation and continue independent assigned work unless blocked.
* Prefer existing implementations, native APIs, installed libraries and maintained licensed alternatives. Consult official documentation for new capabilities.
* Avoid speculative refactoring, unnecessary abstractions and dependencies. Respect licensing and attribution obligations.

Platform

* Preserve JavaScript, TypeScript, TSX and WebAssembly execution. Python is permitted for development tooling, not application execution. No downloaded native executables inside the runtime.
* Share SDK/runtime infrastructure while preserving distinct script and micro-app lifecycles.
* Preserve public SDK, runtime and native boundaries. Prefer shared resources and asynchronous/off-thread expensive work.
* Single user: Jericho writes and runs every mini app and is the only user of the host. Do not add isolation, sandboxing, allow lists or permission restrictions between the host and his apps.
* Distinguish Expo Go, development and production builds, and JS-only versus native IPA changes.
* Obtain approval before introducing native rebuild requirements, paid entitlements or significant dependencies.
* Preserve Expo credentials, Tailscale connections and development services. Never commit or expose secrets or personal infrastructure values.

Roadmap and Documentation

* PLAN.md: current batch, checkpoint IDs and acceptance criteria only.
* docs/ROADMAP.md: progression and required gates. Never bypass gates or infer native approval. S51 approved; S54 dropped.
* Update checkpoint statuses only with evidence. Preserve completed roadmaps; read historical or future sections only when required.
* Update docs/STATUS.md and docs/CHANGELOG.md every patch.
* Retain the latest three releases in docs/{CHANGELOG,STATUS,VALIDATION}.md; archive older entries in corresponding docs/archive/ files.
* Keep generated artifacts out of Git except required tracked files and lockfiles. Regenerate docs/CODEBASE_CONTEXT.md on the development host when needed.
* Avoid unused scaffolding and redundant documentation.

Component Contracts

Read relevant documentation before changing component contracts:

* docs/ARCHITECTURE.md — Host, SDK, runtime and native boundaries.
* docs/DESIGN.md — Required before UI changes. Preserve editor visibility and settings behind the gear beside Run.
* docs/TESTING-GUIDE.md — Device-test and feedback contract.
* sdk/host.d.ts — Public host API declarations.
* src/reference.ts — In-app SDK reference.
* src/testing.ts — Device diagnostics and release validation.

Keep affected architecture, validation and SDK documentation synchronized with implementation.

New host APIs require updates to sdk/host.d.ts and src/reference.ts. SDK changes require corresponding public types, API documentation, compatibility information, examples and tests. SDK work precedes scripts.

Validation

* Use existing package scripts or Just recipes. Validate changed behavior and add focused regression tests.
* Every patch updates RELEASE in src/testing.ts; agent-version.py does this.
* Retain unresolved device checks across patches until Jericho confirms them.
* Distinguish automated checks from physical-device validation.
* When app code or tests change, run npm ci once per session, then agent-check.py. If the install fails, report the checks as not run. Do not build stand-in packages.
* Full host check: npm run check.
* Format only affected files.
* Report actual checks, pre-existing failures, warnings, untested functionality and blockers separately. Never claim skipped checks passed.

Patch Delivery

* Deliver adhdmaxx-X.Y.Z-patch.zip containing changed files only. No standalone docs-only patches or full project ZIPs unless explicitly requested.
* Version-bump every patch: 0.x.y for fixes, including native fixes; 0.x.0 for features.
* Change only the version fields of package.json, app.json and the lockfile (agent-version.py). The installer replaces a file only when its current content matches an expected base.
* ZIP root must contain guarded apply.mjs and files/ directly, without a wrapper directory.
* Resolve payload paths relative to apply.mjs and destinations relative to the current Git repository root.
* Verify ZIP layout and external-staging application.
* Provide the following command with the actual patch version:

git pull --ff-only origin main && patch=adhdmaxx-X.Y.Z-patch.zip && stage=$(mktemp -d) && unzip -o "$patch" -d "$stage" && node "$stage/apply.mjs" && rm -rf -- "$stage" && npm test && npm run typecheck && rm -- "$patch" && giddy -y && git push origin main

* Failed validation must prevent commit and push. Retain the ZIP until required validation passes.
* All terminal commands must appear in code blocks. Do not provide a start command; the existing Expo service handles updates.

## Agent Tools

Claude runs these; Jericho only applies the delivered patch. Use them instead of writing equivalent scripts. Run from the repository root; use --help for options and read their source only to fix them.

| When | Command |
| --- | --- |
| Session start | `python3 tools/agent/agent-init.py` |
| Find code or docs | `python3 tools/agent/agent-context.py "readChunk" --scope src sdk --max-chars 8000` |
| Before reading a large file | `python3 tools/agent/agent-context.py --outline src/core.ts` |
| Validate (test and typecheck) | `python3 tools/agent/agent-check.py` (also: `typecheck`, `lint`, `check`) |
| Bump version | `python3 tools/agent/agent-version.py --fix` or `--feature` (preview: `--dry-run`) |
| Record progress | `python3 tools/agent/agent-checkpoint.py update <ID> --status partial --summary "..."` (also: `list`, `show`, `report`) |
| Package | `python3 tools/agent/agent-patch.py` (preview: `--dry-run`) |

Rules:

* Never hand-edit version numbers or RELEASE, and never write a patch installer. If a tool fails, report its output and fix the tool.
* Do not pipe check or version commands without `set -o pipefail`; a pipe can hide a failure. agent-check.py ends with `RESULT:`.
* If agent-check.py reports missing node_modules, follow the Validation rule on npm ci.
* Checkpoint IDs come from PLAN.md, docs/ROADMAP.md, docs/STATUS.md or docs/Roadmaps/. Completion needs passed validation and evidence; a device confirmation counts only for the update it is given with. Full logs are in .agent/logs/.
* agent-patch.py packages from HEAD. Repeat `--base COMMIT` for the last confirmed version and each version delivered since.
* Before delivery, apply the patch to a disposable clean checkout with external staging (`node <stage>/apply.mjs --dry-run`, then without it) and validate there. Never apply it to the working tree.
* After changing a tool: `python3 -m unittest discover -s tools/agent/tests`.
