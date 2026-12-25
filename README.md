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

- [AGENTS.md](AGENTS.md): canonical development rules, including reuse-before-build.
- [CLAUDE.md](CLAUDE.md): imports those rules for Claude.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): current boundaries.
- [docs/ROADMAP.md](docs/ROADMAP.md): incremental next steps.

## Bootstrapping and reproducibility

Run `npm install` once, verify with `just check`, and commit the resulting `package-lock.json` before enabling CI or reproducible production builds. No dependency versions are auto-upgraded by the starter. This project deliberately uses a minimal App.tsx rather than a large demo template.

The device build and SideStore installation are separate, not yet validated for this project.
