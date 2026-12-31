0.83.5
- Linux with Node 24. Locked install, 239 host tests, TypeScript, 35 agent tests and 10 diagnostic runner tests passed. Full check stops at 24 existing Biome errors. ESLint has five existing warnings.
- YAML parsing, Bash syntax and Swift parsing for both compilation conditions passed. Expo iOS prebuild without pods and dependency check passed. Post-prebuild diagnostics reported 114 host passes and eight native skips because Xcode was unavailable. These host cases overlap the full suite.
- No Apple SDK compilation, simulator execution, live provider, Bark, release upload or device confirmation here. On each provider check one normal run and one short timeout. Compare counts against logs, confirm IPA publication and inspect the result bundle if present. Retain the 0.83.4 device gates.

0.83.4
- Baseline is the applied 0.83.3 patch. User-confirmed Codemagic success and device report on iOS 27.2.1. Images passed both paths with 17 filters and visible content (14,601 ms total, 76 ms longest stall, 17.0 MB host JS heap). PDF, PNG and DOCX previews passed (10,359 ms, 38 ms, 25.1 MB). Registration was available. All reported background entries were active and the forced test was not run. These readings cannot establish a leak rate.
- All ten new tests failed against 0.83.3, as did the stricter HTTP cutoff assertion. Patched tests 239 passed. TypeScript passed. Locked install succeeded with npm warnings about proxy configuration and the esbuild install script. Node warned about module type. ESLint reported five existing require warnings. The full host check stops at 24 existing Biome errors. Expo dependency versions passed.
- Swift 6.1 on Linux parsed all 24 source files in Swift 5 mode. Static review covered the main and child guests, native jobs, WebAssembly and worker lifetimes, event and network teardown, background scheduling, Shortcuts, file coordination and presentation. No Apple SDK typecheck, pod install, IPA build, Instruments or physical run of 0.83.4 here.
- Device gate on 0.83.4. Run both Settings → Testing diagnostics. Check displayed content and dismissal again after cancellation. Open Drag diagnostics after preview, reorder then leave during an external file drop. Return and check for one event per new drop. In Rich diagnostics, change selection and leave immediately. No old selection should affect the next run.
- Start a pending network read or folder watch, stop and restart, then send a new request. Check that only the new run receives its result. Background and resume during startup, then close. Repeat with Instruments Allocations and Leaks attached to host and WebContent, checking for retained sessions and growth after idle.
- Run a background Shortcut with a pending fetch, cancel and rerun. Verify one result and no delayed notifications from the cancelled invocation. Confirm a real scheduled run separately. JavaScriptCore cannot be preempted by a timer on its own queue if the script never yields. File-provider calls already in progress may finish before cancellation is observed. A fetch implementation without a stream reader can buffer text before length checks.

0.83.3
- Base is the supplied 0.83.2 export of 7d71f34. Five new regressions failed before fixes. An initial editor ZIP test read a result after a fixed 20 ms. The helper now awaits completion with a timeout.
- Node 24, locked dependencies (npm ci with lifecycle scripts disabled). 229 tests passed, TypeScript passed, Expo dependency check passed. ESLint has five existing dynamic require warnings. Full host check stops at Biome with 25 existing errors (30 on baseline), 10 warnings and 15 informational diagnostics. Node also warns about module type and npm proxy configuration.
- Swift 6.1 on Linux parsed all 24 module and plugin files in Swift 5 mode. Extracted ImageStep and PaperRequest declarations typechecked and decoded sample image, PDF and preview requests. No Apple SDK semantic check.
- Expo iOS prebuild without pod installation. Apple autolinking resolves eight classes from five local pods. Host and share target iOS 16.4, widget 17.0. Both CI definitions build the Rust archive before pod install. Xcode 27.2 runner availability, Rust cross-build, pods, linking, signing and physical-device behavior remain unverified.
- External staging validated all 31 operations and applied cleanly to a disposable 0.83.2 checkout. A changed paper.ts was rejected before writes. Patched checkout passed tests, typecheck, iOS prebuild, Expo fingerprint and Hermes bundle export. All 13 affected TypeScript files pass Biome without errors.
- On the rebuilt IPA run Settings → Testing → Images and Documents. Verify content on every swipe, dismiss, cancel and reopen. Check Files rename with identical copies, grant clipboard and storage during a run, and retry rich editing, local reorder and external file drops after previews. No device pass inferred.

0.83.2
- Device (screenshots): image and PDF previews showed a name and icon, no content. Which IPA was installed is not known.
- Automated: npm test, typecheck.
- Not run: Swift compile, IPA build, any device check of 0.83.2.

0.83.1
- Device, 0.83.0 report (iOS 27.2.1): passed drag and drop, rich text, charts and reorder, menus and slider, app icon, background script, MCP, git clone/commit, git push, SFTP, SSH, stream, WebSocket, open network. Failed image processing, PDFKit and Quick Look (no error recorded). Drag and drop runs also logged "Preview presentation failed" and one "app not responding".
- Automated: npm test, typecheck.
- Not run: Swift compile, IPA build, any device check of 0.83.1.

## 0.75.0

## 0.79.0
- Automated: npm test (program run in Node), typecheck.
- Not run: Swift compile, JavaScriptCore on iOS, any Shortcuts run.

## 0.78.0
- Automated: npm test, typecheck, iOS bundle export.
- Not run: any device check of chart, reorder or MCP.

## 0.77.0
- Automated: npm test and typecheck.
- Not run: iOS build and any on-screen check of the new nodes. Context menu sizing is the main risk.

## 0.76.0
- Linux: npm test, typecheck, and `python3 modules/adhd-ssh/rust/examples/git_e2e.py` (clone, commit, push, pull, merge, conflict, bad token, path escapes).
- Not run: iOS compile, linking and any device check.
- 0.75.0 device report (iOS 27.2.1, 2026-12-30): network 5/5 passed, including SFTP and SSH.

- Device (0.74.1, iOS 27.2.1): SSH command, stream, WebSocket, open network passed.
- Automated: npm test and typecheck; SFTP core run against a local sshd. Not built for iOS.

## 0.74.1
- Docs only. npm test and typecheck. iOS build still pending.

## 0.74.0
- Automated: npm test and typecheck; Rust core run by hand against a local sshd (password, keys, changed host key, timeout, size cap). Not built for iOS; Swift not compiled; not run on device.

## 0.73.2
- Device (0.73.1, iOS 27.2.1): 3 of 3 network checks passed (stream, WebSocket, no allow list). Background forced run PASS; logged runs were all while active.
- Docs and version change only.

## 0.73.1
- Automated: npm test (191 passed) and typecheck. Swift not compiled. Not run on device.

## 0.73.0
- Automated: redirect, stream, socket and allow-any-host tests run on their own; guest script parses. Full npm test and typecheck not run in the sandbox. Swift not compiled. Not run on device.

## 0.72.0
- Automated: new redirect, stream and socket tests run on their own; guest script parses. Full npm test and typecheck not run in the sandbox. Not run on device.
- Device (0.71.2, iOS 27.2.1): 5 of 5 checks passed; three background runs logged while active, forced run not run.

## 0.71.3
- Automated: agent tool tests (npm mocked). App tests and typecheck not run in the sandbox.

## 0.71.2
- Automated: npm test and typecheck, including the connect check against a fake host. Not run on device.

## 0.71.1
- Automated: npm test and typecheck. Long action sheet not run on device.

## 0.71.0
- Automated: npm test and typecheck. Swift not compiled or run.

## 0.70.1
- Automated: npm test and typecheck. Swift not compiled or run.

## 0.70.0
- Automated: npm test and typecheck. Swift not compiled or run.

## 0.69.0
- Automated: npm test and typecheck. File share not run on device.

## 0.68.0
- Not compiled or run. Widget extension signing under SideStore unproven.

## 0.67.0
- Not compiled or run. 0.66.2 device report (iOS 27.2.1): background download and jobs passed.

## 0.66.0
- Not compiled or run: no Xcode or packages in sandbox.

## 0.65.1
- Not compiled: no Xcode in sandbox. IPA build pending.

## 0.65.0
- Not compiled: no Xcode in sandbox. IPA build pending.

## 0.64.0
Automated: npm test and typecheck passed in a scratch copy. IPA build and device: pending.

## 0.63.15
Automated: npm test and typecheck passed in a scratch copy. Device: check pending.

## 0.63.14
Automated: npm test and typecheck passed in a scratch copy. Device: check pending.

## 0.63.13
Automated: npm test and typecheck passed in a scratch copy. Device: checks pending.

## 0.63.12
Automated: npm test and typecheck passed in a scratch copy. Device: checks pending.

## 0.63.11
Automated: focused chunked-storage script passed on Node 22 (SQLite, with `@noble/hashes` stubbed); full npm test/typecheck not run (no dependencies in the sandbox). Device: checks pending.

## Device reports, iPhone on iOS 27.2.1
- 0.63.0: PASS share text from Notes; PASS share while closed.
- 0.63.2: PASS 6 MB app with 150 data files; PASS survives restart and export; PASS import and edit a 1 MB script. Jericho reported nothing notable about speed.

# Validation archive

## 0.63.10
Automated: changed TS/TSX parsed and folder-selection regression added; full npm test/typecheck not run because sandbox dependencies are incomplete. Device: checks pending.

## 0.63.9
Automated: changed TS/TSX parsed and ZIP helper regression added; full npm test/typecheck not run because sandbox dependencies are incomplete. Device: checks pending.

## 0.63.8
Automated: focused capability and worker tests. Device: worker checks pending. iOS 27.2.1 report for 0.63.7: PASS 2 MB calls; library and browser checks not run.

## 0.63.7
Automated: focused message, network and test-button tests. Device: checks pending.

## 0.63.6
Automated: focused library test. Screens not typechecked in the sandbox. Device: checks pending. iOS 27.2.1 report for 0.63.4: PASS 66 MB survives restart, older data kept, apps survive the move.

## 0.63.5
Automated: focused browse-logic test. Screen not typechecked in the sandbox. Device: Testing checks pending, including those of 0.63.4.

## 0.63.4
Automated: focused library and test-button tests. Device: Testing checks 1-3 pending; the 0.63.3 data check could not be run (no Run button).

## 0.63.3
Automated: tests and typecheck pass (author sandbox). Move and quota logic tested against Node SQLite, not expo-sqlite. Device: Testing checks 1-2 pending.

## 0.63.2
Automated: tests and typecheck pass (author sandbox). Device: Testing checks 1-3 pending. The npm limit has no device check.

## 0.63.1
Roadmap only. 0.63.0 reported working by Jericho, without a per-check report.

## 0.63.0
Automated: tests, typecheck and iOS project generation pass (author sandbox). Swift not compiled. Device: Testing checks 1-2 pending.

## 0.62.0
Automated: tests (171), typecheck and iOS project generation pass (author sandbox). Swift not compiled. Device: Testing checks 1-3 pending.

## 0.61.2
Automated: tests and typecheck pass (author sandbox). Device: Testing checks 1-4 pending.

## 0.61.1
Automated: tests and typecheck pass (author sandbox). Device: nothing to test.

## 0.61.0
Automated: tests, typecheck and iOS project generation pass (author sandbox). Swift compiled in Build iOS IPA. Device: Testing checks 1-3 passed.

## 0.60.8
Automated: tests and typecheck pass (author sandbox). Device: Testing checks 1-8 passed (iOS 27.2.1); S68-B done.

## 0.60.7
Automated: tests and typecheck pass (author sandbox). Device: Testing checks 1-3 passed (iOS 27.2.1).

## 0.60.6
Automated: tests and typecheck pass (author sandbox). Device: Testing checks 1-2 pending.

## 0.60.5
Automated: tests and typecheck pass. Device: Testing checks 1-8 pending.

## 0.60.4
Automated: not run by the author. Device: Testing checks 1-10 pending.

## 0.60.3
Automated: tests and typecheck not run. Device: Testing checks 1-4 pending.

## 0.60.2
Device: Testing checks 1-8 (pending S68-B IPA).

## 0.60.1
0.60.0 server run: 159/160 tests; the failure is fixed here. Typecheck not reached. Device: Testing checks 1-2 (pending S68-B).

## 0.60.0
Automated: not run by the author. Swift not compiled. Device: Testing checks 1-2 (pending S68-B).

## 0.59.0
Automated: `npm run check` passed. Swift not compiled. Device: Testing check 1 (pending S68-B).

## 0.57.0
Automated: tests and typecheck passed. IPA: not built. Device: Testing checks 1-2 (pending).

## 0.56.1
Automated: see STATUS.md. IPA 0.56.0 built and installed. Device: Testing checks 1-7 (pending).

## 0.56.0
Automated: see STATUS.md. IPA workflow: not yet run. 0.55.27 error jump: passed.

## 0.55.27
Automated: see STATUS.md. Device: Testing > Error jump opens its file (pending). 0.55.26 Expo Go loads: passed.

## 0.55.26
Automated: see STATUS.md. Device: Testing > Expo Go still loads (pending).

## 0.55.25
Automated: see STATUS.md. Device: Testing > Error jump opens its file (pending).

## 0.55.24
Automated: see STATUS.md. Device (pending): Settings > Testing.

## 0.55.23
Automated: see STATUS.md. Device (pending): Settings > Testing.

## 0.55.22
Automated: see STATUS.md. Device (iOS 27.2.1): page text readable, Theme follows Control Center. Capabilities without a device check are assumed fine until reported.

## 0.55.21
Automated: see STATUS.md. Device: after switching to light, page text was invisible on a black background.

## 0.55.20
Automated: see STATUS.md. Device (iOS 27.2.1): vault, quota recovery, report export pass. React: count passes, theme fails (stayed "unchanged").

## 0.55.19
Automated: see STATUS.md. Device (pending): Settings > Testing.

## 0.55.18
Automated: see STATUS.md. Device (pending): Settings > Testing.

## 0.55.17
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-2.

## 0.55.16
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-2.

## 0.55.15
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-2.

## 0.55.14
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-2.

## 0.55.13
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3.

## 0.55.12
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.11
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.10
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.9
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.8
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.7
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.6
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.5
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.4
Automated: see STATUS.md. Device (pending): the What’s New sheet appears once after updating.

## 0.55.3
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.55.2
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3 (from 0.55.0).

## 0.55.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3.

## 0.54.2
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-2. 0.54.0 checks still pending.

## 0.54.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-4.

## 0.41.7
Automated: four workspace-view tests pass (adaptive grid, grouping, persistence/reordering, semantic text contrast); TypeScript 6.0.3 parser found no TS/TSX syntax errors in changed files. Full npm check and Expo dependency validation not run: exact project dependencies unavailable in this environment.
Device (pending): Settings > Testing > Workspace redesign. Check grid sizing, grouped folders, manual order, options, search, persistence and both appearances. No native rebuild required by the patch itself.

## 0.53.0
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.52.0
Device (pending): Settings > Testing, check 1.

0.51.0 probe: element blocked, index blocked, markup available.

## 0.51.0
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

Device results so far: 0.49.0 probe “available”; 0.50.0 run times 147, 126, 120 ms.

## 0.50.0
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.49.0
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.48.0
Automated: see STATUS.md. Device (pending): Settings > Testing, check 1.

## 0.47.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3.

## 0.46.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3.

## 0.44.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3.

## 0.43.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-2.

## 0.42.0
Automated: see STATUS.md. Device (pending): Settings > Testing, checks 1-3.

## 0.41.6
Automated: `npm run check` passed — eslint 0 problems (was 45 in eslint-report.json), `biome check` clean, typecheck passed, npm test 76/76, expo install --check up to date.
Device (pending): Settings > Testing once after update; run an app, open a console error into the editor, switch editor files, restart a failed build.

## 0.37.0
Automated: typecheck and npm test passed; iOS bundle exported. The two-finger tap over the web view is not verified on a device.
Device (pending): Settings > Testing, checks 1-3.

## 0.36.0
Automated: typecheck and npm test passed; iOS bundle exported. Row alignment not verified on a device.
Device (pending): Settings > Testing, checks 1-2.

## 0.35.1
Automated: typecheck and npm test passed; iOS bundle exported. Layout fix not verified on a device.
Device (pending): Settings > Testing, check 1.

## 0.35.0 device results (user, iPhone)
To-do task names missing.

## 0.35.0
Automated: typecheck passed; npm test passed (58/58); iOS bundle exported. `expo install --check`: not run (network blocked).
Device (pending): Settings > Testing, checks 1-3.

## 0.34.0
Automated: typecheck passed; npm test passed (55/55); iOS bundle exported. `expo install --check`: not run (network blocked).
Device (pending): Settings > Testing, checks 1-4.

## 0.33.0
Automated: typecheck passed; npm test passed (54/54); iOS bundle exported. `expo install --check`: not run (network blocked).
Device (pending): Settings > Testing, checks 1-4.

## 0.32.0 device results (user, iPhone)
User reports it works.

## 0.32.0
Automated: typecheck passed; npm test passed (51/51); iOS bundle exported. `expo install --check`: not run (network blocked).
Device (pending): Settings > Testing, checks 1-3.

## 0.31.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-3.

## 0.30.0 device results (user, iPhone)
User reports it works; asked for folder copy.

## 0.30.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-2.

## 0.29.0 device results (user, iPhone)
User reports it works.

## 0.29.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-3.

## 0.28.0 device results (user, iPhone)
User reports all working.

## 0.28.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-2.

## 0.27.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-2.

## 0.26.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-3.

## 0.25.0 device results (user, iPhone)
Only failure: tapping empty space did not close the keyboard.

## 0.25.0
Automated: typecheck passed; npm test passed; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-4.

## 0.24.0 device results (user, iPhone)
User asked to remove the keyboard accessory bar; other checks not itemised.

## 0.24.0
Automated: typecheck passed; tests pass (npm test); iOS bundle exported.
Device (pending): Settings > Testing, checks 1-3.

## 0.23.0 device results (user, iPhone)
User reports it works well.

## 0.23.0
Automated: typecheck passed; tests 27/27; iOS bundle exported; test pages also run once in jsdom (not WebKit).
Device (pending): Settings > Testing, checks 1-3.

## 0.22.0 device results (user, iPhone)
User reports all working.

## 0.22.0
Automated: typecheck passed; tests 25/25; iOS bundle exported; `expo install --check` offline only (unreliable).
Device (pending): Settings > Testing, checks 1-4.
Limits: notification delivery, location and Control Center events not run on a device. Scheduled notifications run under Expo Go's identity. Standalone build: expo-notifications config plugin not added (its push entitlement needs a paid account); verify at J-06.

## 0.21.0
Automated: typecheck passed; tests 22/22; iOS bundle exported.
Device (pending): the Testing screen's 5 checks. 0.20.0 results not itemised.

## 0.20.0
Automated: typecheck passed; tests 21/21; iOS bundle exported.
Device (pending): Settings > Testing, checks 1-5.

## 0.19.1
Device (pending): Settings > Testing, check 1.

## 0.19.0 device results (user, iPhone)
User reports everything worked.

## 0.19.0
Device (pending): Settings > Testing, checks 1-5.

## 0.18.0 device results (user, iPhone)
User reports all working.

## 0.18.0
Device (pending): Settings > Testing, checks 1-4.

## 0.17.0 device results (user, iPhone)
User reports it works (individual checks not listed). Feedback: gear wanted on the run screen.

## 0.17.0
Device (pending): Settings > Testing, checks 1-4.
Automated: 16 tests with stand-ins for fflate and sucrase: 15 pass; the line-count test fails only under the stand-in. Typecheck, real `npm test`, iOS bundle: not run.

## 0.16.1 device results (user, iPhone)
Passed: stored and deflated ZIP "Result: 15"; main.ts "Result: 42"; add.wasm "Result: 5"; broken ZIP rejected.
Not tested: export and re-import round trip.

## 0.16.1
Failures found on iPhone (0.16.0), both in editor > Add file > Import file:
- A valid ZIP: "text encoding of its contents can't be determined". Cause: read as text.
- main.ts: "File not allowed". Cause: reserved name treated as an asset.

Automated: 15 tests run with stand-ins for fflate and sucrase (not installed): 14 pass; the line-count test fails only under the stand-in (same on 0.16.0). Full typecheck, real `npm test` and iOS bundle: not run.
Device (pending), after saving the fixtures to Files:
1. Open an app, Add file, Import file, project-deflated.zip: new app "TS project", TypeScript on; Run: "Result: 15", teal. Repeat with project-stored.zip.
2. Same via Home, Add, Import file: same result.
3. Open an app, Add file, Import file, main.ts, Replace: TypeScript on; Run: "Result: 42".
4. Home, Add, Import file, main.ts: new app "main"; Run: "Result: 42".
5. Home, Add, Import file, hello.js: Run logs "JS import ok", "Result: 2".
6. In an app: Add file, Import file, add.wasm: listed, shows "Binary file, 41 bytes". Set main to `const { instance } = await WebAssembly.instantiate(host.files['add.wasm']); return instance.exports.add(2, 3);` (TypeScript off): "Result: 5".
7. Import broken.zip: alert "Not a valid ZIP archive".
8. Hold "TS project", Export .zip, import it: same files; Run: "Result: 15".

## 0.16.0
Automated: typecheck passed; tests 12/12 (WASM in Node, not WebKit); iOS bundle exported.
Device (pending):
1. New script, TypeScript on, `const n: number = 2; return n`: "Result: 2".
2. Add b.ts `export const x: number = 3`; main `import { x } from './b'; return x`: "Result: 3".
3. Main `const = 1`: red "main.ts: ..." with line.
4. Add, WASM test, Run: "Result: 5". Report pass or fail (fails under Lockdown Mode).

## 0.14.0
Automated: typecheck passed; tests 11/11; iOS bundle exported.
Device (pending):
1. Add a.js `module.exports = 2`; main `return require('./a') + 1`: log "Result: 3".
2. In a.js `null.x`: red "a.js: TypeError: ...".
3. `const b = document.createElement('button'); b.textContent = 'hang'; b.onclick = () => { while (true) {} }; document.body.append(b)`: tap; stops within about 6 s.
4. Leave a running app, or background the phone, then return: it restarts or shows Stopped.
5. Counter still keeps its count; leave it idle 30 s: not stopped.

## 0.12.0
Automated: typecheck passed; tests 10/10; iOS bundle exported.
Device (pending):
1. Edit an app: Add file, New file, style.css with body{background:teal}; Run: teal.
2. Add file, Import file, a .json; code console.log(host.files['<name>']) logs its text.
3. Set folder "Work", tag "x": Home, Show picks Work or #x and filters.
4. Hold the app, Export .zip, Save to Files; Add, Import file, pick it: same files, folder, tags; storage off.
5. Import a zip without manifest.json: "Import failed".

## 0.10.0
Automated: `tsc --noEmit` passed; tests 8/8; `expo export --platform ios` bundled; `expo install --check` offline only (unreliable). UI reviewed from code, no screenshots.
Device (pending):
1. Home: gear, plus, app icons; pinned app shows a pin. Tap +, New script.
2. Settings, Theme: Dark, Light, System. Each applies at once to screens and a running app; Dark survives force-quit.
3. Editor: focus code, header shows Done; it hides the keyboard, then Run returns. Caret stays visible.
4. Run Counter: console clears the home indicator; Stop and Restart icons work.
5. Largest text size with Grid on: one column, nothing clipped.
6. VoiceOver: header buttons are named; an app row offers "Options" in the Actions rotor.

## 0.9.0 (pending)
- Code on two lines: `console.warn("hi")` then `null.x`. Run: orange "hi", red "Line 2: ...". Errors only hides "hi".

## 0.8.0 (pending)
- Hold the last app, Pin: it moves to the top with a star; force-quit, reopen: still there. Unpin: it moves back.

## 0.7.0 (pending)
- Run Counter, tap Stop: app disappears, "Stopped"; tap Restart: it returns with the same count.

## 0.6.0 (pending)\n- Save hi.js (console.log(1)) to Files. Add, Import file, pick it: editor opens "hi"; Run logs 1.\n- Import a .png: "Import failed".\n- Add replaces New in earlier checks (Add, New script).\n\n## 0.5.0 (pending)
- Home, pull down, type "cou": only Counter apps show; "zzz": "No matches".
- Settings, Sort by name on: list is alphabetical.
- Hold an app, Share code: share sheet holds the source.
- Edit, type at the end of long code: caret stays above the keyboard.

## 0.4.0 (pending)
- Hold Counter, Duplicate: "Counter copy" appears; running it fails with storage not granted.
- Hold the copy, Delete, confirm: it disappears.
- Settings, turn Grid on, go back: grid. Force-quit and reopen: still grid (replaces the old Grid button in check 6).

## 0.3.0 (pending)
- Home, editor, runner look right in light and dark mode.
- iOS Larger Text: rows grow, nothing clips.
- Hold an app, edit name and code, go back: changes persist.

## 0.2.3
Device checks, additionally:
7. Code `for (let i = 0; i < 100; i++) console.log(i)`, Run: "Stopped", "Too many messages".
8. Code `for (let i = 0; i < 11; i++) await host.storage.set("k" + i, "x".repeat(99000))` with Allow storage on: "Storage quota exceeded".

## 0.2.2
User report: app runs on device (0.2.1). Header overlap fix and checks below not yet verified.

## 0.2.0
Automated: `npm test` (result in CHANGELOG). Typecheck: not run (no node_modules/network in build sandbox).
Device (pending):
1. Open in Expo Go: "ADHDMaxx" lists Counter.
2. Tap Counter, tap the button 3 times, go back, reopen: "Count: 3".
3. Hold Counter, turn Allow storage off, tap Run: "Failed", "Storage permission not granted".
4. New, set code to `while (true) {}`, Run: "Stopped" after 10 s, Back still works.
5. Code `await fetch('https://example.com')`: "Failed".
6. Grid, force-quit, reopen: grid persists. Check dark mode.
