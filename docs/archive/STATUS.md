0.83.5 adds optional diagnostics before IPA packaging on Codemagic and GitHub Actions. See [setup and results](IOS-DIAGNOSTICS.md). Both macOS runs, simulator execution and physical device checks are pending. Keep the 0.83.4 rebuild requirement and open PLAN.md checks.

0.83.4 isolates run lifetimes and cleans up pending native and JavaScript work. A new IPA and device validation are required. The user confirmed a successful Codemagic build and both diagnostic passes for 0.83.3. F-1 through F-3 are closed for that release. F-4 and the other PLAN.md checks remain pending. Scheduled background execution is unconfirmed.

0.83.3 stabilizes Files review, live permissions, document previews and editor transfers. Install a rebuilt IPA before judging the native fixes. F-1 through F-4 remain open. Keep the other unverified items in PLAN.md pending.

0.83.2 keeps previewed files until Quick Look is gone, blocks the preview checks on older IPAs and installs their test files. Needs a new IPA; device checks pending.

0.83.1 fixes how Quick Look judges a presentation and makes the image and PDF checks report their errors. 13 checks passed on 0.83.0 (iOS 27.2.1) and were removed. Needs a new IPA; device checks pending.

0.83.0 adds UI 7 rich text editing and native transfer tiles. New IPA and physical device checks pending.

0.82.0 adds native image processing and Image diagnostics. IPA and device validation pending.

0.81.0 adds PDFKit, Quick Look and Document diagnostics. Requires a new IPA. Device checks pending.

0.80.2 adds the iOS Files workspace. Native build and device checks pending. See sdk/Files.md.

0.79.0: headless script engine (JavaScriptCore) behind a new Shortcuts action; needs a new IPA and device check.

0.78.0: charts, drag to reorder, `host.mcp` written; JS only on top of the 0.77.0 IPA. Device checks pending.

0.77.0: native menus, context menu, slider and progress written (N-E05); needs a new IPA and device check.

0.76.0: N-D04 `host.git` written (libgit2); needs a new IPA and device check. 0.75.0: SFTP, SSH and network checks passed on iPhone (5/5).

0.75.0: SFTP and app icon written; needs a new IPA and device check. 0.74.1: SSH command passed on iPhone.

0.74.1: SDK docs updated. 0.74.0 SSH build and device check pending.

0.74.0: N-D03 `host.ssh.exec` written with russh; needs the Rust build step, a new IPA and a device check.

0.73.2: agent rules now describe a single-user app. 0.73.1 report (iOS 27.2.1): stream, WebSocket and open network passed. N-D03 wanted; Citadel declined, library not yet approved.

0.73.1: editor fix, tests and agent rules. 0.72.0 and 0.73.0 device checks still pending; their native part still waits for the next IPA.

0.73.0: open network access for mini apps, at Jericho's request. Device checks for 0.72.0 and 0.73.0 pending. Native part (ATS, transfer redirects) waits for the next IPA.

0.72.0: N-D01 streaming, WebSocket and redirect modes (JS only; device checks pending). 0.71.2 report passed Bluetooth scan and connect, network status, discovery and shared text file. N-D03 awaits approval of a native SSH library.

0.71.3: agent tooling and docs only. 0.71.x device checks still pending; the 0.71.0 IPA still applies.

0.71.2: connect test could not use the picked device (fixed, device check pending). JS only; the 0.71.0 IPA still applies.

0.71.1: connect test showed only some devices (fixed, device check pending). JS only; the 0.71.0 IPA still applies.

0.71.0: Bluetooth LE and local network written; IPA build and device checks pending. 0.70.x checks (shared text file, resume) still open and use the same IPA.

0.70.1: 0.70.0 report: file share and background upload passed; shared text file gave its path (fixed, device check pending). Resume not device-tested.

0.70.0: phase C code complete; uploads, resume and opening text files written, IPA build and device checks pending (S68-C).

0.69.0: 0.68.0 device report (iOS 27.2.1) passed 8/8: activities, widget, Spotlight, share to app, background download, jobs. File share device check pending. S63 has only been seen on forced runs with the app active.

0.68.0: widget and Live Activity written, build, signing and device checks pending.

0.67.0: Spotlight and share-to-app written, build and device checks pending. 0.66.2 background download passed.

0.66.0: S64 downloads written, IPA build unverified.

0.65.1: second AdhdBackground compile fix written, IPA build unverified. S63 device checks pending.

0.65.0: AdhdBackground compile fix written, IPA build unverified. S63 device checks pending.

0.64.0: S63 background task and launch workaround written; IPA build and device checks pending. 0.63.15 checks not yet reported.

0.63.15: S61 investigated; S62 `host.job` written, device check pending. 0.63.14 checks passed on iPhone.

0.63.14: Run all on Testing written; device check pending. Background work (S61–S64) is next. P-D2, P-D3, P-L01, P-L03, P-L04, P-L05 device checks still pending.

0.63.13: P-L04 GLB assets written; device checks pending.

0.63.12: SDK document fix for 0.63.11 (chunked files, package limits); device checks pending.

0.63.11: P-D3 chunked files and higher package limits (P-L01) written; device checks pending.

0.63.10: P-L03 data download controls moved above the file list; folder selection and folder download added. Source checks passed; device checks pending.

0.63.9: P-L03 data downloads and clipboard copy written; source checks passed; device checks pending.

0.63.8: P-L05 Web Workers written; device checks pending. 0.63.7 limits check passed. Next is P-D3 chunked/binary.

0.63.7: P-D3 small caps raised to 10 MB; chunked/binary still open. Device check pending.

0.63.6: P-D2 lazy loading written; device check pending. 0.63.4 checks 1-3 passed (P-D1, records split). 0.63.5 browser checks pending.

0.63.5: P-L03 data browser written; device checks pending. Next is P-D3.

0.63.4: P-D2 records split (lazy loading still open); data check has its Run button. P-D1 and P-D2 device checks pending.

0.63.3: P-D1 written; device checks pending. 0.63.0 share and 0.63.2 limit checks passed. Next is P-D2.

0.63.2: P-L01 and P-L02 written; device checks pending. Next is P-L03.

0.63.1: Jericho reports 0.63.0 working (no per-check report). Next is P-L01 and P-L02; the rest of S67 waits.

0.63.0: 0.62.0 IPA build failed on APPLICATION_EXTENSION_API_ONLY; fixed, not yet rebuilt. 0.61.2 link checks passed on iPhone (iOS 27.2.1).

0.62.0: share extension test written; Swift not compiled and SideStore signing not tried. Do not add App Groups or file sharing until the device result is in.

0.61.2: S67a deep links written; device checks pending. Spotlight not started. Next is the share extension test (approved 2026-12-28).

0.61.1: S66 passed on iPhone. Next is S67, not approved; see its note in Roadmap-7.

0.61.0: S68-B passed on iPhone. S66 written; needs the new IPA (docs/SHORTCUTS.md). Swift not compiled yet; device checks pending.

0.60.8: Phase B device checks restored for S68-B; results pending.

0.60.7: SQL migration, undo and console fixes confirmed on iPhone. S68-B still pending.

0.60.6: editor undo/outdent and console scrolling fixes (S50a follow-up); device checks pending. S68-B still pending.

0.60.5: S68-B device validation pending; next is S66 (native).

0.60.4: S65h/i; tests, typecheck and device checks pending.

0.60.3: S65f/g; SQL migrate failure not yet explained; tests and typecheck not run.

0.60.2: Phase B device checks restored for S68-B; tests not run by the author.

0.60.1: SDK document fix for 0.60.0; tests not run by the author. Device checks pending S68-B.

0.60.0: S65d, S65e implemented; source checks only, tests not run. Swift not compiled; device checks pending S68-B.

0.59.0: S65c implemented; automated checks only. Swift not compiled.

0.58.0: S65a, S65b implemented; automated checks only. Swift not compiled; device checks pending S68-B.

0.57.0: Roadmap 7 S60, S65 implemented; automated checks only. Needs a new IPA; Swift not compiled yet.

0.56.0: IPA build failed in ExpoModulesWorkletsAdapter (missing WORKLETS_STABLE_API_TARGET). Persistent config plugin supplies API target 0.14.0 only to that pod. Prior session reported successful prebuild and tests; native compilation and SideStore validation remain pending. Error jump passed on device (iOS 27.2.1).

0.55.27: error jump check added. 0.55.26 passed on device (iOS 27.2.1): Expo Go loads.

# Status archive

0.55.26: S51 started. Dependency install and checks run by the patch command; not seen on a device.

0.55.25: review findings fixed. Not run by the author: typecheck, lint, biome (no dependencies available). Not seen on a device.

0.55.24: S38, S50 done. 144/144 tests, typecheck, lint, biome pass. Heap and stall readings not seen on a device.

0.55.23: S48 closed; S38 partial until the timing report. 143/143 tests, typecheck, lint, biome pass. Timings not seen on a device.

0.55.22: page background fix. 142/142 tests, typecheck, lint, biome pass. Not seen on a device.

0.55.21: React example theme fix. 141/141 tests, typecheck, lint, biome pass. Theme events unconfirmed on a device.

0.55.20: S47; S48 blocked on iPhone results. 141/141 tests, typecheck, lint, biome pass. 0.55.13 to 0.55.20 not seen on a device.

0.55.19: S45, S46. 138/138 tests, typecheck, lint, biome pass. Testing screen and examples not seen on a device; 0.55.13 to 0.55.19 not seen on a device.

0.55.18: S43, S44. 133/133 tests, typecheck, lint, biome pass. React example not run on a device; 0.55.13 to 0.55.18 not seen on a device.

0.55.17: S40-S42 (Roadmap 5 started; S38 still open). 127/127 tests, typecheck, lint, biome pass. 0.55.13 to 0.55.17 not seen on a device.

0.55.16: S36, S37; S38 partial (no phone timings). 123/123 tests, typecheck, lint, biome pass. 0.55.13 to 0.55.16 not seen on a device.

0.55.15: S33-S35. 122/122 tests, typecheck, lint, biome pass. 0.55.13 to 0.55.15 not seen on a device. WASM memory is uncapped.

0.55.14: S30-S32; Roadmap 2 closed (not device-evidenced), Roadmap 4 active. 121/121 tests, typecheck, lint, biome pass. 0.55.13 and 0.55.14 not seen on a device.

0.55.13: S13-S16 implemented, awaiting device checks (marked [~]); Roadmap 2 stays active. 119/119 tests, typecheck, lint, biome pass. Hidden-guest calls not seen on a device.

0.55.12: S10, S11, S12. 116/116 tests, typecheck, lint, biome pass. 0.55.8 to 0.55.12 not seen on a device.

0.55.11: S27, S28, S29, S20; Roadmap 3 closed, Roadmap 2 active. 115/115 tests, typecheck, lint, biome pass. 0.55.8 to 0.55.11 not seen on a device.

0.55.10: S26. 112/112 tests, typecheck, lint, biome pass. 0.55.8 to 0.55.10 not seen on a device.

0.55.9: S25. 111/111 tests, typecheck, lint, biome pass. 0.55.8 and 0.55.9 not seen on a device.

0.55.8: S24. 110/110 tests, typecheck, lint, biome pass. Dialogs not seen on a device.

0.55.7: S23. 108/108 tests, typecheck, lint, biome pass. 0.55.6 works on device; 0.55.7 check pending.

0.55.6: S21, S22. 107/107 tests, typecheck, lint, biome pass. 0.55.5 works on device; 0.55.6 check pending.

0.55.5: S21 error codes; Roadmap 1 closed, SDK consolidation moved ahead of scripts. 106/106 tests, typecheck, lint, biome pass. Device check pending.

0.55.4: What’s New sheet. 105/105 tests, typecheck, lint, biome pass. Not seen on a device.

0.55.3: S03, S04; npm scan fix. 104/104 tests, typecheck, lint, biome pass. 0.55.0 device checks dropped unverified. Device check pending.

0.55.2: Roadmap 1 batch 1. 103/103 tests, typecheck, lint, biome pass; `expo install --check` not run (no network). 0.55.0 device check pending.

0.55.1: older doc entries archived; no app change. 0.55.0 device check pending.

0.55.0: date and time control; test app syntax error fixed. Device check pending.

0.54.2: runs survive leaving the app; device check pending.

0.54.1: patch command no longer stops on lint; no app change. 0.54.0 device checks still pending.

0.54.0: permissions and hosts allowed at install, updates remove dropped ones, run screen chrome follows its switches. Automated: npm test 101/101, typecheck, lint and biome pass. Device check pending.

0.53.3: patch command updated; no app change.

0.53.2: WASM test button removed; device check pending.

0.53.1: Edit mode header overlap fixed; device check pending.

0.53.0: drag-to-arrange (R13 drag part); device feel unverified.

0.52.0: child-frame bypass blocked (no complete fix in Expo Go); warning added. Next: fixes from use.

0.51.0: child-frame lockdown, device probe pending. Run times 147/126/120 ms: no speed fix needed. R63 deferred: Expo Go stays until the app behaves as wanted.

0.50.0: R61 and R62 partial; waiting on device timings and the 0.49.0 frame probe. Next: frame gap, R63.

0.49.0: R52 implemented, R60 partial (child-frame WebRTC open); device validation pending. Next: R61, R62.

0.48.0: R51 implemented, R50 code-audited; device validation pending. Next: R52, R60.

0.47.0: test hints, R43 and first R50 fix (HTML theme) implemented; device validation pending (also R10–R12, R20–R22, R30–R32, R40–R42); R13 deferred. Automated: npm test 94/94; eslint, biome and typecheck pass (expo install --check not run). Next: finish R50 audit (React/TSX, keyboard, fullscreen), R51.
