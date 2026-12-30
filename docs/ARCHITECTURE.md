# Architecture
- `app/`: native screens (launcher, editor, runner). Runner is the only bridge host.
- `src/core.ts`: host API v1, message validation, guest document. No React Native imports.
- `src/store.ts`: AsyncStorage library and per-app data. `src/ui.tsx`: tokens.
Boundary: WebView guest, CSP blocks fetch, navigation denied, host validates messages and checks permission.
Limits: not a hardened sandbox (WebRTC not covered by CSP); storage and files are rows in a per-app `data:` SQLite database (`src/data-store.ts`), separate from `host.sql` (1 MB AsyncStorage fallback without SQLite); 50 guest messages/s; 10 s startup limit.
Distribution stays on Expo Go until the app behaves as wanted (R63 deferred).
Theme: `Library.theme` applied with `Appearance.setColorScheme`; icons via `expo-symbols`.
`src/pack.ts`: ZIP packages (fflate), path and size validation. Assets reach the guest as `host.files`.
A script (`kind`) is torn down when it returns; an app stays. Heartbeat: 5 s silence stops the guest; time in the background does not count. A run is kept when the app is left. `require` is CommonJS over app files.
`src/compile.ts`: sucrase strips types on the host before launch; no type checking.
`.wasm` assets are stored as base64 and reach the guest as `Uint8Array` in `host.files`. Imports are read as bytes; ZIPs are detected by name or signature.
`host.wasm(path)` instantiates a packaged module with no host imports; memory is not capped, Stop and the heartbeat still apply. Device checks live in `src/testing.ts`.
`CAPABILITIES` in `src/core.ts` lists guest methods and their permission. `host.fs` (`src/fs.ts`) is a per-app text file map in AsyncStorage.
`host.fetch` is performed by the runner (`src/net.ts`) against the per-app host list; redirects are followed by iOS and an unlisted final host is discarded after sending. Secrets (`src/secrets.ts`) use the keychain; Expo Go shares its keychain across projects.
Device APIs (`src/device.ts`) validate in one place; the runner supplies the native calls. The startup limit pauses while a host call is open.
Photos reach the guest as resized JPEG data URLs. `sdk/host.d.ts` types the guest API; `src/reference.ts` is its in-app listing.
`src/events.ts` holds one native source per subscribed event and releases all when a run ends. `src/notify.ts` prefixes notification ids with the app id. Native notification, location and event code is in `src/system.ts`.
`src/permissions.ts` lists grants and revokes them; `app/permissions.tsx` is its screen. Packaged pages are resolved inside the guest, against `host.files` only.
Guest page defaults are `PAGE_CSS` in `src/core.ts`. `src/keyboard.ts` pads the run screen by the measured keyboard overlap (`src/layout.ts`).
`src/ui-schema.ts` validates guest UI trees; `src/render.tsx` maps each type to a native component. The runner draws it over the still-running WebView.
UI handlers live in the guest; native controls send back only an id (`window.__ui`).
- The `datetime` node maps to @react-native-community/datetimepicker (bundled in Expo Go); values are epoch milliseconds.
- Navigation: the guest owns the screen list; `useScreens` hides a swiped screen and calls `onBack`. `src/ui-state.ts` holds the pure rules.
- `src/highlight.ts` (prismjs) colors the editor, `src/editor.ts` holds editing rules, `src/code-editor.tsx` the view; `src/ui-diagnostics.ts` holds warnings and the tree outline.
- `src/workspaces.ts` holds workspace rules; workspaces are stored in the library, and apps are referenced by id.
- `repair` in `src/workspaces.ts` cleans stored workspaces on every library read. `packageMeta` in `src/core.ts` checks manifest `version` and `sdk` at import.
- `src/install.ts` validates a picked file before install; `src/integrity.ts` checks SHA-256 per file (corruption and edits, not authorship).
- Package identity is manifest `id` (`MiniApp.packageId`). `src/install.ts` holds update and rollback rules, `src/install-flow.ts` commits and `app/install.tsx` reviews. One previous release is kept; data is not versioned.
- `src/sdk-modules.ts` holds the built-in guest modules as source, embedded in the guest document; packaged files of the same name win. Templates are mini-apps flagged `template`; `examples/` holds importable packages.
- `runChrome` and `trackTap` in `src/layout.ts` decide the run screen bar. The tap is read by React Native, outside the guest.


- Semantic colours live in `src/theme.ts`, resolved by `color` in `src/ui.tsx` (see docs/DESIGN.md). Adaptive grid metrics live in `src/workspace-style.ts`. Existing app-specific icons, colour choices and backgrounds are preserved. `src/workspaces.ts` owns the grouped list partition and existing persisted order, not the runtime.
- Workspace edit mode updates the same collection and layout fields as customization; manual reorder disables alphabetical sorting and cannot cross pinned/unpinned boundaries. No SDK or package format changes are required.

## Security limitations (R60, unresolved)
- A device confirmed child frames exposed WebRTC (0.49.0). 0.51.0 runs the lockdown in every frame and hides frame windows. Device: createElement and index paths blocked, `srcdoc` markup still exposes WebRTC. Open; no complete fix found in Expo Go. Treat Allowed hosts as advisory.
- Redirect checks rely on the native fetch honouring `redirect: 'manual'`; not verified on a device.
- Checksums detect damage, not authorship. An update or rollback removes grants the release no longer lists in `needs`.

## SDK inventory (S02, 0.55.1 code)
Public: `sdk/host.d.ts`, `sdk/modules.d.ts`, package manifest. Everything in `src/` is internal. Permission gate: `denied` in `src/core.ts`.

| Capability | Ver | Grant | Implementation |
|---|---|---|---|
| storage | 2 | storage | `src/store.ts` |
| fs | 1 | storage | `src/fs.ts` |
| secrets | 2 | secrets | `src/secrets.ts` |
| net | 3 | none | `src/net.ts`, `src/stream.ts` |
| clipboard, share, device, haptics | 1 | clipboard only | `src/device.ts` |
| photos | 1 | photos | `src/device.ts`, `src/pick-image.ts` |
| location | 1 | location | `src/device.ts`, `src/system.ts` |
| notify | 1 | notify | `src/notify.ts`, `src/system.ts` |
| events | 1 | per event | `src/events.ts` |
| launcher | 1 | launcher | `src/launcher-sdk.ts` |
| ui | 4 | none | `src/ui-schema.ts`, `src/render.tsx`, `src/dialogs.ts` |
| run | 1 | user confirms open | `src/run-sdk.ts`, `app/run/[id].tsx` |
| permissions | 1 | user confirms | `src/permissions.ts`, `app/run/[id].tsx` |
| wasm | 2 | none | guest runtime, `src/core.ts` |
| worker | 1 | none | guest runtime, `src/core.ts` |

- Modules: `sdk/store`, `sdk/format`, `sdk/ui` (`src/sdk-modules.ts`); npm via esm.sh (`src/npm.ts`, cached by `src/store.ts`).
- Runtime: one WebView per run; JS, TS, JSX (`src/compile.ts`), WASM, packaged HTML/CSS. Native modules: Expo Go set only.
- Packages: `.js`, `.json` manifest, ZIP (`src/pack.ts`, `src/install.ts`, `src/integrity.ts`).

## Gaps found (input to S03)
- 0.73.0 (Jericho): mini apps have open network access, from the host and from the page. No allow list. Child frames stay blocked to protect the host bridge.
- npm downloads from esm.sh need no permission and are outside Allowed hosts.
- Only react, react-dom and three are version-pinned; other unversioned imports can resolve differently per device.
- npm imports are untyped in `sdk/modules.d.ts`.
- No test renders the native screens; `app/` is checked by source assertions and on device.
- Errors are message strings with no codes (S21).
- `denied` repeats the permission list in `src/permissions.ts`.
- Guest runtime is one untyped template string in `src/core.ts`.
- Large screens: `app/index.tsx`, `app/run/[id].tsx`.

## SDK boundaries and compatibility (S04)
- Public contract: `host.*`, UI node types, `sdk/*` modules, manifest fields. `src/` may change freely behind it.
- Additions keep host API 1 and raise that capability's version. Removing or changing a call needs a new `API_VERSION`.
- Migration: keep the old name as an adapter for one host API version; stored app data is never rewritten by an SDK change.
- Native modules stay in the Expo Go set until Roadmap 6.

- Script calls: `src/calls.tsx` runs each in a hidden WebView with the script's own grants; rules (depth, cycles, limits) are in `src/script.ts`. Screen-free host calls are shared through `src/host-call.ts`; `run.save` state is `state:<id>` in AsyncStorage.
- Web Workers (P-L05, replaces S37's refusal): CSP `worker-src blob:` only. A worker has no host bridge, so permissions stay with the page; it inherits the CSP (network allowed) and ends when the guest WebView unmounts (Stop, finish, leave).
- S38, measured on the build machine (not a phone): compile of 95 KB JS or TS about 11 ms, page assembly under 1 ms. No change justified until device timings say otherwise.

## Local native modules
`adhd-shortcuts` passes Run Script requests to JS through UserDefaults and notifications. The intent itself is `plugins/shortcuts/ScriptIntents.swift`, added to the app target by `plugins/withShortcuts.js`.
They live in `modules/`, load with `requireOptionalNativeModule`, and a missing one is dropped from `host.capabilities`. `adhd-folders`: folder picker, bookmarks and coordinated file access; grants are stored per mini-app in JS. The same module holds CryptoKit and PBKDF2 jobs. `host.sql` and `host.kv` use expo-sqlite, one file per mini-app, loaded only when the build has it.

`modules/adhd-radio` (N-D06, N-D02): CoreBluetooth central, NWPathMonitor and Bonjour. Bluetooth state is confined to one queue; a connection belongs to one mini-app and `release` ends it with the run. TypeScript validates every argument first. Discoverable types are fixed by `NSBonjourServices`.

## Incoming links
`app/+native-intent.ts` receives every external URL and never lets one navigate by path. `src/links.ts` accepts `adhdmaxx://run/<id>[?input=]` only; the root layout checks Allow links, asks, then hands the input over in memory. In-app navigation does not pass through it.

`plugins/withShareExtension.js` adds the `ADHDMaxxShare` target (S67 test). It has no App Group: it opens `adhdmaxx://share?text=`, which the app only shows. Any app can send that URL.
