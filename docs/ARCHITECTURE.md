# Architecture

## Implemented
Expo-managed React Native starter, TypeScript, a single entry screen, Just aliases and two small diagnostic/sync scripts. No backend, runtime, storage or custom native entitlements.

## Intended (not yet implemented)
- Native host: mini-app launcher, files and projects.
- Sandboxed guest: JavaScript/WebAssembly in isolated WebView with typed permissioned bridge.
- Data: app-scoped file storage and SQLite when required.
- Optional integrations: GitHub, AI providers and MCP, each permission-controlled.
- Build/runtime infrastructure: existing Jericho/Tailscale service and shared GitHub Actions workflows outside this repository.

Do not pre-create abstract modules until a working feature needs them.
