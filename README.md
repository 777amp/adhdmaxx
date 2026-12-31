# ADHDMaxx

Minimal Expo / React Native starter for the iPhone mini-app host. No unused SDK, custom infrastructure or speculative feature directories.

## Quick start

```sh
npm install
npm run start:go
```

Or use [Just](https://just.systems/):

```sh
just --list
just install
just go
just check
just doctor
```

Development-client mode: `just dev-client`. Standard mode: `just start`. To safely fast-forward the current branch: `just sync` (requires clean worktree and configured upstream).

Your existing Jericho / Tailscale / Expo token / systemd setup remains external to this repository. Do not copy secrets here.

## Sources of truth

- [AGENTS.md](AGENTS.md): canonical development rules, including PR-first delivery and reuse-before-build.
- [CLAUDE.md](CLAUDE.md): imports those rules for Claude.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): current boundaries.
- [docs/ROADMAP.md](docs/ROADMAP.md): incremental next steps.

## Bootstrapping and reproducibility

Run `npm install` once, verify with `just check`, and commit the resulting `package-lock.json` before enabling CI or reproducible production builds. No dependency versions are auto-upgraded by the starter. This project keeps screens in app/ without a demo template.

The device build and SideStore installation are separate, not yet validated for this project.

## Claude skill

`skills/adhdmaxx-miniapp.zip` is the claude.ai mini-app skill. Unzip it to edit, then zip the `adhdmaxx-miniapp` folder again.

The SDK skill ships as a Claude plugin in [`docs/claude`](docs/claude): `.claude-plugin/plugin.json`, the `adhdmaxx-sdk` skill under `skills/`, a generated `llms-full.txt`, and `adhdmaxx-sdk.zip`. Build it with `npm run sdk`.
