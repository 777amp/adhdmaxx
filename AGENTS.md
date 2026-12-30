ADHDMaxx — Agent Instructions

Canonical rules for all coding agents. Agent-specific instruction files must reference these rules rather than duplicate them. Repository rules override generic skills.

Objective

Maintain an iPhone-first Expo / React Native / TypeScript platform for independently installable micro-apps and executable scripts. Prioritize SDK stability, runtime reliability, strict typing, secure isolation, native capabilities, mobile UX and free-tier-compatible builds.

Workflow

* Read AGENTS.md once per session.
* For roadmap work, read PLAN.md, docs/STATUS.md and relevant checkpoint sections. Skip unrelated documentation for explicit fixes.
* Search source and docs/CODEBASE_CONTEXT.md by relevant symbols. Source is authoritative; avoid full index reads and routine regeneration.
* Load only relevant skills, including the Expo skill for applicable work.
* Batch independent reads. Implement once sufficient evidence exists.
* Complete 2–3 related checkpoints per requested roadmap batch, in dependency order. Cumulative patches require explicit request.
* After one meaningfully different unsuccessful approach, record the limitation and continue independent assigned work unless blocked.
* Prefer existing implementations, native APIs, installed libraries and maintained licensed alternatives. Consult official documentation for new capabilities.
* Avoid speculative refactoring, unnecessary abstractions and dependencies. Respect licensing, attribution and security obligations.

Platform and Security

* Preserve JavaScript, TypeScript, TSX and WebAssembly execution. Python is permitted for development tooling, not application execution. No downloaded native executables inside the runtime.
* Share SDK/runtime infrastructure while preserving distinct script and micro-app lifecycles.
* Preserve public SDK, runtime and native boundaries. Prefer shared resources and asynchronous/off-thread expensive work.
* Maintain isolation, permissions, filesystem boundaries and credential protection.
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
* Update RELEASE in src/testing.ts every patch.
* Retain unresolved device checks across patches until Jericho confirms them.
* Distinguish automated checks from physical-device validation.
* Run focused sandbox checks with available dependencies; defer full checks to Jericho when resources are limited. Do not install dependencies solely for optional sandbox validation.
* Full host check: npm run check.
* Format only affected files.
* Report actual checks, pre-existing failures, warnings, untested functionality and blockers separately. Never claim skipped checks passed.

Patch Delivery

* Deliver adhdmaxx-X.Y.Z-patch.zip containing changed files only. No standalone docs-only patches or full project ZIPs unless explicitly requested.
* Version-bump every patch: 0.x.y for fixes, including native fixes; 0.x.0 for features.
* Make targeted package.json, app.json and lockfile changes; no wholesale replacements.
* ZIP root must contain guarded apply.mjs and files/ directly, without a wrapper directory.
* Resolve payload paths relative to apply.mjs and destinations relative to the current Git repository root.
* Verify ZIP layout and external-staging application.
* Provide the following command with the actual patch version:

git pull --ff-only origin main && patch=adhdmaxx-X.Y.Z-patch.zip && stage=$(mktemp -d) && unzip -o "$patch" -d "$stage" && node "$stage/apply.mjs" && rm -rf -- "$stage" && npm test && npm run typecheck && rm -- "$patch" && giddy -y && git push origin main

* Failed validation must prevent commit and push. Retain the ZIP until required validation passes.
* All terminal commands must appear in code blocks. Do not provide a start command; the existing Expo service handles updates.

## Agent Tools

Use preconfigured utilities in tools/agent/ instead of
recreating deterministic operations. Treat them as CLI tools.
Use --help for additional arguments. Inspect source only
when troubleshooting or modifying a tool.

### Initialize
Once per session:
    python3 tools/agent/agent-init.py

### Context
Find relevant implementation, types, tests and documentation:
    python3 tools/agent/agent-context.py "readChunk"

Restrict search scope and output:
    python3 tools/agent/agent-context.py "readChunk" --scope src sdk --max-chars 8000

### Validation
Run tests and typecheck with compact output:
    python3 tools/agent/agent-check.py

Run individual or full checks:
    python3 tools/agent/agent-check.py typecheck
    python3 tools/agent/agent-check.py check

Full logs are in .agent/logs/. Read only when necessary.

### Version
Preview a version bump:
    python3 tools/agent/agent-version.py --fix --dry-run

Apply the appropriate bump:
    python3 tools/agent/agent-version.py --fix
    python3 tools/agent/agent-version.py --feature

### Checkpoints
Inspect current progress:
    python3 tools/agent/agent-checkpoint.py list

Record implementation evidence:
    python3 tools/agent/agent-checkpoint.py update S68 --status implemented --summary "API implemented" --validation passed --evidence "Tests passed"

Record pending device validation:
    python3 tools/agent/agent-checkpoint.py update S68 --status partial --summary "Native API implemented" --device-required --validation deferred --next "Verify on device"

Generate progress summary:
    python3 tools/agent/agent-checkpoint.py report

Use actual checkpoint IDs and evidence.
Update canonical roadmap documents accordingly.

### Patch
Preview changed files:
    python3 tools/agent/agent-patch.py --dry-run

Generate patch:
    python3 tools/agent/agent-patch.py

Cumulative patch, only when explicitly requested:
    python3 tools/agent/agent-patch.py --base BASE_COMMIT

Verify external-staging application before delivery.

agent-patch.py automatically packages
tools/agent/templates/apply.mjs as the root apply.mjs
inside each patch ZIP.

Do not read, modify, or regenerate the template unless
diagnosing a packaging or installation failure.

Verify the generated installer against a disposable
baseline checkout using external staging:
    node /path/to/extracted/patch/apply.mjs --dry-run
    node /path/to/extracted/patch/apply.mjs

Never apply the generated patch to the already-modified
development workspace.

### Rules
- Exclude tool implementations from routine exploration.
- Execute tools only when relevant to the current task.
- Never bypass failed validation.
- Never fabricate evidence or checkpoint completion.
- Do not install dependencies solely for optional checks.
- Repository export and Dropbox upload are host-side only.