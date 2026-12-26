# Architecture
- `app/`: native screens (launcher, editor, runner). Runner is the only bridge host.
- `src/core.ts`: host API v1, message validation, guest document. No React Native imports.
- `src/store.ts`: AsyncStorage library and per-app data. `src/ui.tsx`: tokens.
Boundary: WebView guest, CSP blocks fetch, navigation denied, host validates messages and checks permission.
Limits: not a hardened sandbox (WebRTC not covered by CSP); no storage quota; 10 s limit covers startup only.
Not built: workspaces, import, packages, WASM.
