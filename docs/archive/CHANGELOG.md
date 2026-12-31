0.83.5
- Run host diagnostics and an isolated eight-case XCTest suite after device compilation on both providers. Share timeout handling and reports. Keep diagnostics advisory and preserve mandatory IPA checks.
- Include summaries in Bark and release notes. Retain reports, logs and available Xcode result bundles with the build. See [diagnostic options](IOS-DIAGNOSTICS.md).

0.83.4
- Discard stale replies, child calls and timeouts across restarts. Release failed scripts, retained page state, late folder watches and jobs. Keep background transfers independent of guest lifetime.
- Detach stream and socket handlers, release discarded responses and enforce response bounds while reading. Avoid temporary number arrays when decoding WebAssembly and workspace bytes. Revoke worker blob URLs.
- Cancel headless Shortcuts downloads on completion and release timers by ID. Bound in-flight fetches to eight, pending callbacks to 4096 and retained log text to 2 MB per invocation. Keep the existing 25-second deadline and 2 MB response limit.
- Clear Bluetooth waits on release and bound the peripheral cache. Drop late progress updates and verify the final download size before publishing.
- Guard picker completion, Quick Look dismissal, document and image cancellation, stale editor actions and in-flight drag exports.
- Ten regression tests added. Existing HTTP test now requires early cancellation at the character limit. Public SDK signatures, storage layout and dependencies unchanged. Requires a new IPA.

0.83.3
- Files only associates a rename when both sides are unique. Ignore entries that disappear during discovery. Preserve user-data filenames such as __proto__ and release folder access if setup throws.
- Keep the Quick Look timeout from racing an accepted presentation or dismissal. Isolate preview UI on the main actor. Resolve implicit output areas consistently for later reads and enforce the advertised image bridge version.
- Refresh rich text and transfer permissions after in-run approval. Reject invalidated local drags. Preserve HTML line-break styles and validate links after entity decoding.
- Reset data view state on route changes, synchronize slider values after commit and wait for guest completion in ZIP and WebAssembly tests.
- No dependency, public SDK or storage layout changes. Native changes require an IPA rebuild.

0.83.2: previews keep their files; image and document checks install their own samples into Files and ask whether content showed. The claude.ai mini-app skill is in skills/adhdmaxx-miniapp.zip. Needs a new IPA.

0.83.1: Quick Look no longer rejects before the preview has had time to open. Image and PDF checks run by themselves and report why they failed. Passed checks removed. Needs a new IPA.

0.83.0 adds UI 7 rich text editing and native transfer tiles. New IPA and physical device checks pending.

0.82.0 adds native image processing and Image diagnostics. IPA and device validation pending.

0.81.0 adds PDFKit, Quick Look and Document diagnostics. Requires a new IPA. Device checks pending.

0.80.2 adds the iOS Files workspace. Native build and device checks pending. See sdk/Files.md.

## 0.80.1
- `reorder` shows drag handles, so a drag moves the row instead of scrolling the screen.

## 0.80.0
- Settings > App icon: Original, Paper, Terminal, Amber and Indigo (`expo-alternate-app-icons`). Needs a new IPA.

## 0.79.4
- Checks that need native code are blocked on an older IPA. The Delete item in the charts check now changes a visible line.

## 0.79.3
- The background Shortcuts check adds its finished script. What’s New is current, and a test fails if a release does not update it.

## 0.79.2
- Tests are split by area (`tests/<area>.test.ts`, shared fakes in `tests/support/`); `npm test` picks up new files by itself. Same 199 tests.

## 0.79.1
- SDK types include the `conflict` error code. SDK docs and skill cover background runs, newer UI nodes, git and MCP, and correct the package and `choose` limits.

## 0.75.0

## 0.79.0
- Shortcuts action "Run Script in Background": runs an allowed script without opening the app. Has `host.run.input`, `host.fetch`, `host.notify.schedule`, `console` and `setTimeout`. One file only; 25 s limit.

## 0.78.0
- `host.mcp`: list and call tools on remote MCP servers (2026-07-28 and older session protocol).
- `capabilities.ui` 6: `chart` and `reorder` nodes; `menu` takes `style: 'sheet'`, which `confirm` in `sdk/ui` now uses.
- Git conflicts report `conflict`.

## 0.77.0
- `capabilities.ui` 5: `menu` is a SwiftUI menu; new `contextMenu`, `slider` and `progress` nodes; menu item icons. Adds `@expo/ui`.
- Builds without Expo UI fall back to action sheets and a stepper.

## 0.76.0
- `host.git`: clone, pull, commit, push, branches and repository files over http(s). libgit2 (GPL-2.0 with linking exception) in the Rust library, HTTP through ureq/rustls.
- `host.ssh` calls can now carry more than 100 KB (`ssh.write` up to its 5 MB limit).

- SFTP: `host.ssh.list/read/write/mkdir/rename/remove` (ssh 2). New app icon. Needs a new IPA.

## 0.74.1
- SDK skill and docs caught up: new APIs listed, network permissions marked unenforced. No behaviour change.

## 0.74.0
- `host.ssh.exec` (russh). Needs a new IPA with a Rust build step.

## 0.73.2
- AGENTS.md: removed the isolation rules. Citadel declined for N-D03. No behaviour change.

## 0.73.1
- Fix: the editor called the removed `setHosts`, which failed the typecheck and would throw when the editor reloaded an app. JS only.
- Tooling: tests build missing ZIP fixtures. AGENTS.md: patches cover every unconfirmed version; one npm ci per session for real checks.

## 0.73.0
- Mini apps have open network access: no allow list, `http`/`ws` accepted, and the page's own `fetch`, `WebSocket`, `EventSource` and WebRTC work.
- JS applies on the 0.71.0 IPA. Plain `http`/`ws`, and background transfers redirected to another host, need the next IPA.

## 0.72.0
- `host.stream(url, init)` reads a response as it arrives; `host.socket(url)` opens a `wss://` WebSocket (`capabilities.net` 3).
- `fetch` takes `redirect: 'follow' | 'manual' | 'error'`; timeout up to 120 s. JS only; the 0.71.0 IPA still applies.

## 0.71.3
- Tooling: fixed and improved the agent tools and patch installer; added their tests; updated AGENTS.md; removed the guide for the missing dx tool. No app behavior change.

## 0.71.2
- Fix: the Bluetooth connect test failed with `device.id` undefined after picking a device. JS only.

## 0.71.1
- Fix: the Bluetooth connect test lists every device found. `host.ui.choose` takes up to 100 options (was 20). JS only.

## 0.71.0
- `host.bluetooth` (N-D06): scan, connect, read, write, subscribe. `host.network` (N-D02): status and local discovery. New Bluetooth and Local network permissions. Manifest schema now accepts `folders`. Needs a new IPA.

## 0.70.1
- Fix: a text file shared to ADHDMaxx sends its text, not its path. Needs a new IPA.

## 0.70.0
- `host.transfer.upload` and `resume` (transfer 2, S64). Text files can be opened in ADHDMaxx (S67). Needs a new IPA.

## 0.69.0
- `host.share({ file })` shares a `host.fs` file (share 2). JS only.
- SDK distribution is generated from the contracts (`npm run sdk`, S70 part) with compatibility data and examples.

## 0.68.0
- Launcher widget and `host.activity` Live Activities (S67b, part). Needs a new IPA.

## 0.67.0
- Spotlight lists apps with Allow links on (S67a). Shared text can be sent to one of them (S67, part). Needs a new IPA.

## 0.66.2
- Fix type error in the `host.transfer` unavailable code.

## 0.66.1
- Test covers the `host.transfer` calls.

## 0.66.0
- `host.transfer`: background downloads (S64, part). Needs a new IPA.

## 0.65.1
- Fix iOS compile error: drop the `reactHost` check, not visible to Swift (needs a new IPA).

## 0.65.0
- Fix iOS build: AdhdBackground pod dependencies and import; workflow prints compile errors (needs a new IPA).

## 0.64.0
- Background task with a run log (needs a new IPA). Test report includes it.

## 0.63.15
- `host.job`: one resumable job per app (S62).

## 0.63.14
- Testing has Run all: runs every check, then opens the report to share.

## 0.63.13
- Packages can hold self-contained `.glb` models: validated, exported, imported and loaded offline (P-L04).

## 0.63.12
- SDK document lists `host.fs.append`, `host.fs.size` and the ranged read.

## 0.63.11
- `host.fs.append`, `host.fs.size` and `host.fs.read(path, { offset, length })` for files past 10 MB (P-D3; fs capability 2). The data view opens and downloads them.
- Package limits: ZIP 20 MB, 50 MB unpacked (P-L01).

# Changelog archive

## 0.63.10
- Data view: download controls are above the file list; folders can be selected for ZIP downloads and contents can be copied (P-L03).

## 0.63.9
- Data view: select multiple files and download them as a ZIP; copy full contents to the clipboard (P-L03).

## 0.63.8
- `host.worker(path)`: Web Workers from packaged files, without host or network (P-L05).
- Device-check apps run in development mode.

## 0.63.7
- Network responses, clipboard, folder writes, crypto data, run state and script results: up to 10 MB (P-D3, part).

## 0.63.6
- App code and files load only when needed (P-D2). Going back to 0.63.5 would open apps with empty code.

## 0.63.5
- Long-press an app, then Data: browse, export and delete its storage, files, database and run state; delete secrets by name (P-L03).

## 0.63.4
- Each app is saved in its own record (P-D2, part). Going back to 0.63.3 would not read the moved library.
- Testing: the saved-data check has its Run button.

## 0.63.3
- Saved data: 200 MB storage and 500 MB files per app, 10 MB per call, kept as SQLite rows. SQL databases about 1 GB (P-D1). Older data moves on first use.

## 0.63.2
- Much higher package limits: ZIP 10 MB, 25 MB unpacked, 1000 files, 5 MB scripts, npm 30 MB / 500 files (P-L01, P-L02).

## 0.63.1
- Roadmap: package limits and mini-app data access (P-L01–P-L05) now come before all other work. No app behaviour changes.

## 0.63.0
- Fixed the IPA build: the share extension now uses extension-only APIs.

## 0.62.0
- Share extension test (S67, part): shared text or a web address is shown in the app. Needs a new IPA.

## 0.61.2
- Deep links (S67a, part): Allow links per mini-app, asked before running.
- Every other external adhdmaxx:// URL is now ignored; before, it could open any screen.

## 0.61.1
- Shortcuts confirmed; passed device checks cleared; handoff note for S67.

## 0.61.0
- Run scripts from Shortcuts and Siri (S66). Needs a new IPA.

## 0.60.8
- Restored the remaining Phase B device checks.

## 0.60.7
- Restored the database migration device check.

## 0.60.6
- Undo no longer merges typing with an earlier edit; outdent keeps the selection end; the console stays put while you read.

## 0.60.5
- Database writes run once (fixes migration failure). Test results record themselves and export with output.

## 0.60.4
- Hint bubbles point at targets; updates first in Settings; all Phase B checks kept.

## 0.60.3
- Testing: plain-word results, numbered steps, linked tests; rechecks for device failures.

## 0.60.2
- Testing: all Phase B device checks (S68-B), plus job cancellation.

## 0.60.1
- SDK document lists the kv calls (failing test).

## 0.60.0
- S65d: `host.crypto`, `host.sql`, `host.kv` (expo-sqlite). S65e: PBKDF2 jobs with progress, cancellation and limits; native jobs end with called scripts. Needs a new IPA.

## 0.59.0
- S65c: chunked read/write, `folders.hash` (SHA-256 job), `folders.watch`/`changes`. folders v3. Needs a new IPA.

## 0.58.0
- S65a: pickFile, stat, mkdir, move, delete, `ifVersion` writes. S65b: native ZIP zip/unzip jobs.

## 0.57.0
- S60: missing native capabilities are omitted and reject `unsupported`. S65: `host.folders` with persistent folder bookmarks (new IPA). `.gitignore` now ignores only the root `ios/` and `android/`.

## 0.56.1
- S53: device checks for the development build. S55: baseline recorded. Settings shows Expo Go or Development build. Fixed stale IPA workflow test.

## 0.56.0
- S51a: manual unsigned IPA workflow. S50a closed. Version rule recorded.
- S51a build correction: persistent Expo config plugin defines Worklets C++ API target 0.14.0 for ExpoModulesWorkletsAdapter; no dependency changes. Native compilation remains pending.

## 0.55.27
- Testing: error jump check.

## 0.55.26
- S51: bundle identifier com.777amp.adhdmaxx and expo-dev-client. S54 dropped.

## 0.55.25
- Review fixes: grant and saved-state isolation, notifications kept on a failed update, editor drafts and error jump, render handlers, emoji workspace icons, review-script safety; iOS bundle identifier set.

## 0.55.24
- Test timings add host heap and longest stall; S38 closed with limits noted; native audit added.

## 0.55.23
- Testing report includes build and run timings; S48 closed.

## 0.55.22
- Web pages paint their own background; fixes invisible text after switching appearance.

## 0.55.21
- React example shows the current theme; first device report recorded.

## 0.55.20
- Backward compatibility tests for old packages, saved apps and public methods.

## 0.55.19
- Testing: areas, Passed/Failed, exportable report. Runtime failure-recovery tests.

## 0.55.18
- Vault and React reference packages; package lifecycle, integrity and uninstall tests.

## 0.55.17
- Capability matrix and contract tests; missing .wasm rejects with `invalid`.

## 0.55.16
- Errors show code and file trace; build time in the console.

## 0.55.15
- Called scripts: bounded logs, no orphans, no photos or share sheet. Fixed stale saved state after an unawaited save.

## 0.55.14
- Console shows errors, undefined, maps; folder index imports; syntax and wasm errors name file and line.

## 0.55.13
- Scripts listed apart; `host.run.call`, `host.run.save`/`saved`, Allow running scripts, exit status lines.

## 0.55.12
- Scripts and apps: manifest `type`, Run as script, script lifecycle.

## 0.55.11
- SDK: `host.permissions` list and request; manifest `requires` and schema.

## 0.55.10
- SDK: `import()` in every script; `host.wasm(path, imports)`.

## 0.55.9
- SDK: `host.run` progress, open and input; `console.info` and `console.debug`.

## 0.55.8
- SDK: native alert, confirm, choose, prompt and announce; button `label`; `--host-warn`.

## 0.55.7
- SDK: request cancellation, timeout, json(); network, timeout and cancelled error codes.

## 0.55.6
- SDK: storage.remove and storage.keys, secrets.list; secrets.remove returns true or false.

## 0.55.5
- SDK: rejected host calls carry `error.code`; launcher setters typed as returning null.

## 0.55.4
- What’s New is its own sheet; Tests is a separate page.

## 0.55.3
- Fix: require() in a comment or string no longer triggers an npm download.
- Testing shows only this release's checks; npm imports added to the SDK reference.

## 0.55.2
- Docs: SDK inventory (S02), npm import docs, roadmap path case fixed.

## 0.55.1
- Docs: releases older than the last three moved to docs/archive/.

## 0.55.0
- Native UI: `datetime` control (adds @react-native-community/datetimepicker; `host.capabilities.ui` is 3).
- Fix: the 0.54.2 test apps had a syntax error.

## 0.54.2
- Leaving the app no longer ends the running mini-app; it resumes on return. If iOS reclaims the page, it restarts.

## 0.54.1
- AGENTS.md: lint and format issues no longer stop the patch command.

## 0.54.0
- Install and update sheets have Allow switches for requested permissions and hosts.
- Updates and rollbacks remove permissions and hosts the release no longer asks for. Exports list an app’s grants if it has no `needs`.
- Console only in Development mode; top bar only with Top bar on (two-finger tap reveals it).
- Removed the hosts bypass warning and the "no permissions" and "not verified" lines.

## 0.53.3
- AGENTS.md: patch one-liner now pulls, applies, checks, runs `giddy -y` and pushes.

## 0.53.2
- Removed the leftover "WASM test" button from the Add menu. An app already created from it stays; uninstall it from its options.

## 0.53.1
- Fix: Edit mode no longer hides apps under the top bar; the title is the workspace name.

## 0.53.0
- Rearrange by dragging in an Edit mode on the launcher; the up/down order sheet is gone.

## 0.52.0
- R60: install sheet and app settings warn that Allowed hosts can be bypassed.

## 0.51.0
- R60: network lockdown runs in child frames (WebRTC bypass confirmed on a device).

## 0.50.0
- R61: development runs log their finish time; undo history is bounded by size.
- R62: a test keeps docs/SDK.md in step with the SDK reference.

## 0.49.0
- Two-finger reveal shows the gear beside Stop.
- R52: manifest `needs` is listed at install (the example kit needed manual grants).
- R60: 8 open requests per run; limitations recorded in ARCHITECTURE.md.

## 0.48.0
- R51: example packages (TypeScript kit, HTML page), saved as .zip from Testing.
- R50: code audit found no further change; device check pending.
- Testing lists only the current patch's checks.

## 0.47.0
- Test hints: the current step floats over the screen being tested; drag, step, minimize, close.
- R43: `host.` completions in the editor. Live static analysis rejected (see PLAN.md).
- R50: HTML mini-apps use the app's dark palette; links and controls use the tint.

## 0.46.0
- R30–R32: install/update sheet with version change, release notes, progress, retry and completion; rollback asks first. New optional manifest `changelog`.
- R31: host releases show as What’s New in Testing.
- R40/R41: console panel with filters, search, copy, clear, restart, empty state and show/hide.
- R42: save status, file row opens Files, SDK reference button and search.
- Fix: mini-app `section` components no longer gain separators (0.44.0 regression).

## 0.44.0
- R20: global settings with large title, icon rows, chevrons, inset separators and footers.
- R21: workspace and mini-app settings state their scope; all options kept.
- R22: revoking permissions and removing test apps now ask first.

## 0.43.0
- R11: pin badge, folder rename/remove, app counts in the switcher, icons in the app menu, actions on empty workspaces. Layout choice now lives only in Edit workspace.
- R12: live preview in workspace settings; small/medium/large grid icons, kept in export/import.
- R13 deferred until R10 layouts are accepted on a device.

## 0.42.0
- R00: roadmap v1 archived verbatim; AGENTS.md records the replacement.
- R01/R02: docs/DESIGN.md with screen inventory and reference map.
- Dark mode uses Claude-inspired colours on every native screen, including the editor; light mode uses iOS system colours (the workspace alabaster palette is gone).
- `npm run check` no longer lints References/.

## 0.41.7
- Workspace-specific light and charcoal palettes, native system fonts and symbol icons.
- Adaptive classic/compact grids; grouped and compact list modes; existing wide tiles retained.
- Separate workspace editing sheet with layout selection, order controls and existing customization access.
- List options are now explicitly reachable; all existing app management and launch paths are retained.
- Four targeted workspace regression tests and a versioned device fixture.

## 0.41.6
- ESLint clean: fixed all react-hooks, unused-import and duplicate-import findings.
- Biome added for lint and formatting; `npm run check` now runs the whole suite.
- Run screen rebuilds stay keyed to their app; a failed build still shows its error on Restart.
- Editor resets search state on file switch without an extra render; folder tiles use a real component.

## 0.41.5
- Uninstall keeps the app listed until its data is cleared, so it can be retried.
- Parallel runs share a package download; only version 1 .wasm files import.
- Saving a workspace no longer freezes an unedited Home; a #folder stays selectable.
- Stale error banners, popup timers and error-line jumps are cleared; update prompts list launcher access.

## 0.41.4
- Deleting another file keeps the open one; blank workspace names are ignored.
- A package that fails to load can be retried; packages named like object members download.
- The 12-workspace limit includes Home; export keeps a color background.
- Errors in .tsx and .jsx link to their line; rows center and tall images fit; edits clear the error highlight.

## 0.41.3
- `export` after code on the same line compiles; console accepts circular values and BigInt.
- The 10 s startup limit starts when the app loads and is not reset by host calls.
- Folder reload checks file sizes first; bad stored workspace icons no longer crash.
- Undo survives the TypeScript switch; failed notification cleanup can be retried.

## 0.41.2
- Imports check the size on disk before reading a file.
- The editor saves only what changed and reloads on return; import clears typed tags and hosts.
- Valid names for .wasm loaders; quick workspace switches no longer overwrite each other.
- Run screen shows load errors; backgrounding keeps a Failed status.

## 0.41.1
- Redirects are checked before they are followed; oversize downloads stop early.
- Export refuses packages that import would reject; UTF-8 bytes count; the root manifest.json wins.
- Oversize or invalid host calls fail instead of hanging.

## 0.41.0
- Editor opens on Settings, with Files and Code tabs.

## 0.40.1
- Test fix: copies now expect launcher permission off.

## 0.40.0
- host.launcher: change the workspace and app icons from a mini-app (Allow launcher changes).
- Emoji, SF Symbol or photo icons; workspace background color or photo.
- manifest.json accepts icon and color.

## 0.39.0
- JSX/TSX and React; npm imports (from esm.sh, cached for offline use).
- Save to folder / Reload from folder through Files.

## 0.38.1
- Removed the Reorder button and reorder mode.

## 0.38.0
- Launcher: squircle icon grid, folders, per-app icon and color.
- Workspace dropdown and popup menus replace action sheets.
- Workspaces: icon, icon shape, hidden names, more colors.

## 0.37.0
- Mini-apps run full screen. Per app: Development mode (bar, tools, console) and Top bar.
- A two-finger tap, a failure or a freeze brings up the bar with Exit.
- Apps opened full screen restart after returning from the background.

## 0.36.1
- Patch fix: includes the 0.35.1 files that 0.36.0 assumed were already applied.

## 0.36.0
- Templates are your own mini-apps: hold one, Use as template. Removed the four built-in templates; they are packages in `examples/`.
- Fixed: text in settings rows sat above center.

## 0.35.1
- Fixed: toggle names were invisible inside a row (To-do list template).

## 0.35.0
- I-08: built-in modules `sdk/store` and `sdk/format`.
- I-09: `sdk/ui` components.
- I-10: templates (Counter, To-do list, Notes, Converter) under + > From template.

## 0.34.0
- I-05: deactivate and activate mini-apps.
- I-06: importing a package with the same `id` offers an update that keeps data, permissions and name.
- I-07: roll back to the previous version; Delete is now Uninstall.

## 0.33.0
- I-04: packages are validated and confirmed before installing; broken scripts or JSON are refused.
- I-11: exports carry SHA-256 checksums that import verifies.
- New dependency: @noble/hashes.

## 0.32.0
- H-09: stored workspaces drop deleted apps and invalid values on load.
- H-10: export and import a workspace as .json (app references, not app code).
- I-03: manifest `version` and `sdk`; packages needing a newer host API are refused.

## 0.31.0
- G-09: editor text size, indent, line numbers and auto indent in Settings.
- H-03 to H-08: workspaces with their own apps, order, layout and color.
- Folders can be duplicated.
- Grid layout and Sort by name moved to Workspace settings.

## 0.30.0
- G-08: folder tree, rename, move and duplicate files.
- G-10: tap an error to open its line, lines for required files, console filter, search, copy and clear.

## 0.29.0
- G-05: line numbers, sideways scrolling, auto indent, indent and outdent.
- G-06: undo and redo per file.
- G-07: find and replace.

## 0.28.0
- F-12: "did you mean" errors, warnings, Inspect UI, draw failures contained, oversized trees rejected instead of hanging.
- G-04: syntax colors for JS, TS, JSON, HTML and CSS.
- New dependency: prismjs.

## 0.27.0
- F-09: `input`, `toggle`, `stepper`, `picker`.
- F-11: `navigation` and `screen` with native push, back button and swipe back.
- Handler ids from the last 8 redraws keep working, so fast typing is not lost.

## 0.26.0
- F-08: native button, menu and sheet.
- F-10: `onPress`/`onClose` handlers and `host.ui.mount(state, view)`.
- Tapping empty page space closes the keyboard.

## 0.25.0
- F-05 to F-07: `host.ui.render(tree)` draws native layouts, text, icons and images.
- Removed the keyboard accessory bar in mini-apps.

## 0.24.0
- F-03: `--host-*` colors, safe-area padding, Dynamic Type and overflow defaults for guest pages.
- F-04: the run screen stays above the keyboard; the console hides while typing.

## 0.23.0
- E-13: Settings > Permissions, revoke one or all per app.
- F-02: packaged .html files load packaged CSS and scripts via `<link>` and `<script src>`.

## 0.22.0
- E-11: `host.notify.schedule/cancel/list` ("Allow notifications"), `host.location()` ("Allow location").
- E-12: `host.on(appstate|theme|location|notification)`, released on Stop and leave.
- New dependencies: expo-location, expo-notifications.

## 0.21.0
- E-10: `host.photos.pick/take`, "Allow camera and photos".
- E-14: `sdk/host.d.ts`, docs/SDK.md, Settings > SDK reference.
- Testing page redesigned; opens once after each update.

## 0.20.0
- E-08: `host.clipboard.read/write` ("Allow clipboard"), `host.share(text)`.
- E-09: `host.device()`, `host.haptics(type)`.

## 0.19.1
- Label on the "Allowed hosts" box.

## 0.19.0
- E-06: `host.secrets.get/set/remove` (iOS keychain via expo-secure-store), "Allow secrets".
- E-07: `host.fetch` over HTTPS to "Allowed hosts" only; 8 s, 80 KB response.

## 0.18.0
- Gear on the run screen opens the editor.
- E-04: capability registry, `host.capabilities`. E-05: `host.fs.read/write/list/remove` (text, 1 MB, 100 files).

## 0.17.0
- Settings > Testing with generated test apps and ZIPs.
- Editor: app settings behind a gear; selecting .wasm keeps the code visible and offers to load it.
- D-12: `await host.wasm(path)` returns a module's exports. AGENTS.md: user feedback rules.

## 0.16.1
- Fixed: editor import reads files as bytes; ZIP imports as a new app; main.ts/main.js replace the main source.
- Added .wasm assets, UTF-8 and ZIP checks, clearer import errors, test fixtures.

## 0.16.0
TypeScript (types stripped), WASM test sample.

## 0.14.0
require() modules, return values, clearer errors, hang watchdog, stop on leave/background.

## 0.12.0
ZIP import/export, multi-file apps, assets via host.files, folders and tags.

## 0.10.0
SF Symbols, theme setting, grouped layouts, keyboard Done, safe-area console, VoiceOver and large text support.

## 0.9.0
Log levels, error filter, error line numbers.

## 0.8.0
Pin mini-apps; stable ids.

## 0.7.0
Stop button; master roadmap restored.

## 0.6.0\nImport .js files and manifest v1 packages.\n\n## 0.5.0
Search, sort by name, share code, editor keyboard fix.

## 0.4.0
Hold menu (edit, duplicate, delete), Settings screen.

## 0.3.0
Design tokens, shared components, screen states.

## 0.2.3
CSP base-uri/form-action, message rate limit, storage quota.

## 0.2.2
Runner: content no longer under header; console hidden when empty.

## 0.2.1
Fix 5 type errors (FlatList slots, WebView generic).

## 0.2.0
Launcher, editor, WebView runtime (host API v1), storage permission. `npm test` 2/2.
