# ADHDMaxx SDK

Claude.ai uploadable, skills-only plugin. Install the ZIP via Claude's customization interface. No CLI install, hooks, MCP, paid services, or remote server connection is required just to load the skill.

## What it contains

- `skills/adhdmaxx-sdk` — the mini-app SDK skill: the `host` API reference, public TypeScript types, manifest schema, compatibility matrix, packaging limits, and runnable example packages.
- `skills/adhdmaxx-sdk/references/host-api.md` — the full Host API v1 documentation, generated from `docs/SDK.md`.
- `llms-full.txt` — a plain-text index of every file in this plugin, for contexts that consume a single file.

## When to use it

Use the skill for building, editing, debugging, reviewing, and packaging ADHDMaxx mini-apps and headless scripts that target Host API v1. Do not use it for modifying the Expo/React Native host app itself.

Start with `SKILL.md`, then load only the reference you need: host API calls, UI and modules, or manifest and packaging. Check `host.capabilities` before calling experimental or versioned APIs, and always check `error.code` rather than `error.message`.

## Building

The skill references, plugin manifest, `llms-full.txt`, and ZIP are generated from the authoritative contracts (`sdk/*`, `docs/SDK.md`, `examples/*`, `src/core.ts`) by `npm run sdk`. Do not hand-edit generated files: edit the sources and re-run the build. `SKILL.md` and the two guide files are written by hand.

See SOURCES.md for provenance and packaging decisions. The root manifest is `.claude-plugin/plugin.json`; the skill lives under `skills/`. No nested plugin manifests.
