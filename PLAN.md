# Plan: batch 1 (0.2.0)
Goal: create, edit, run sandboxed JS mini-apps in Expo Go. Scope: launcher, guest runtime, storage + permission.
Spec: script body gets `host`, `console`; DOM is its UI. host.storage.get/set needs the per-app Storage switch, enforced natively.
- [x] 1 Contracts and tests
- [x] 2 Launcher, editor, persistence
- [x] 3 WebView runtime and bridge
- [x] 4 Docs
Decisions:
- expo-router for native stack; rejected: hand-rolled screen state (no swipe back).
- AsyncStorage; rejected: SQLite (not needed yet).
- WebView guest; rejected: eval in host (no isolation).
- RN Switch (native UISwitch); rejected: @expo/ui (extra dependency for one toggle).
- Deps added by `expo install` on your machine (no network here); lockfile updates then.
Files: src/core.ts contracts; src/store.ts persistence; src/ui.tsx tokens; app/* screens.
