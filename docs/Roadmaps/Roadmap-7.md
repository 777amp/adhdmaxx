# ADHDMaxx — Roadmap 7: Native SDK expansion

Baseline: 0.53.3.

Prerequisite: Roadmap-6.md.

Next roadmap: Roadmap-8.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## Priority: package limits and mini-app data (before any other patch)

Requested by Jericho, 2026-12-28. Complete and device-validate these before any other checkpoint, including the rest of S67. Expected to be JS-only; confirm per item and get approval before anything needs a new IPA.

Storage plan, in order:

- [~] P-D1 Saved data: `host.storage` and `host.fs` as SQLite rows (200 MB and 500 MB per app), 10 MB per data call, SQL about 1 GB. Device checks pending.
- [~] P-D2 Library: split the single `library` record so each app's code and files are stored and loaded on their own. Needed before package limits rise again.
- [~] P-D3 Large and binary data: blobs and chunked or streamed reads and writes past 10 MB; raise the other small caps (network body, folder, device and crypto 80 KB; `run.save` 100 KB; script result 45 KB).
- [~] P-L01 (part) Raise package limits again after P-D2. 0.63.2 values passed on iPhone; 0.63.11 raises them again, device check pending.
- [x] P-L02 Runtime npm limit 30 MB / 500 files (the limit itself has no device check).
- [~] P-L03 Access data stored by mini apps: browse, view, export and delete (`host.storage`, files, SQLite). Keep isolation between mini apps. Secrets: names only unless Jericho asks.
- [~] P-L04 Packaged GLB assets: binary import/export, validation, offline loading. Written in 0.63.13; device checks pending.
- [~] P-L05 Web Workers. Reverses S37 (`docs/ARCHITECTURE.md`); keep network and permission limits inside workers, and make Stop end them.

Device checks record their own results and timings; do not ask Jericho to time or note things the app can measure.

## Native phases B–E

Jericho, 2026-12-28: background work (S61, S62, S63, S64) comes next, before the rest of S67, S67a and S67b.

Follow the phase order below, with the existing checkpoint identifiers preserved. Split each phase into 2–3 related checkpoints per patch batch. Phase ordering intentionally puts filesystem before background jobs; S61–S64 move to phase C without being deleted. Use the build policy in Roadmap-6.md.

### Phase B — Native filesystem and computation

Build gate B — filesystem and compute IPA.

- [x] S60 Establish consistent native-module bridge architecture, capability discovery, permission enforcement, typed errors and Expo Go fallbacks; prefer existing Expo modules, then thin local Swift Expo modules.
- [x] S65 Implement persistent security-scoped folder bookmarks; resolve stale bookmarks, balance scoped access, handle provider revocation and restrict operations to explicitly granted roots.
- [x] S65a Expand external file/directory editing and file/folder pickers; support user-selected iCloud Drive and other Files providers without private iCloud containers. Validate coordinated reads/writes, conflicts, cancellation and persistence across relaunch.
- [x] S65b Native ZIP compression/extraction: asynchronous work, progress, cancellation, safe paths and resource limits, verified outputs.
- [x] S65c File change monitoring and large-file streaming/hashing; handle unsupported providers and avoid reading entire large files into memory.
- [x] S65d Native cryptographic operations, SQLite and high-performance key-value storage, with per-app data isolation, credential rules and migration compatibility.
- [x] S65e Off-thread native computation and resource/progress management; benchmark against existing implementations before replacing them.
- [x] S65f Fix 0.60.2 device failures (checks 2, 4, 7) and show test results in plain words.
- [x] S65g Testing screen: numbered steps and visible links between dependent tests.
- [x] S65h Hints as bubbles pointing at the target button or area, never covering it.
- [x] S65i Settings: What’s New, What to test and app version at the top.
- [x] S68-B Build/validate gate B: combine native changes into one IPA, verify installation, persistent directory access after restart, external edits, providers, archive safety, streaming, storage and computation on physical iPhone.

### Phase C — iOS system integration

Build gate C — iOS integration IPA.

- [x] S66 Implement Shortcuts and App Intents in the main app for installed scripts and supported micro-app actions; enforce grants and define input/output, cancellation and lifecycle behavior.
- [~] S67 Incoming share extension and outgoing share sheet for text/files; test extension provisioning and App Groups under SideStore before relying on shared containers.
  - 0.62.0: bare test written (`plugins/withShareExtension.js`), approved 2026-12-28. Build, SideStore signing and device checks pending. No App Groups. File sharing and the outgoing sheet are not started.
- [x] S67a Custom URL schemes/deep links (validate untrusted inputs) and Core Spotlight indexing of opt-in nonsecret app content. Use existing schemes first; defer HTTPS Universal Links unless paid entitlement is explicitly approved.
  - 0.61.2: deep links written (`src/links.ts`, `app/+native-intent.ts`), device checks pending. Spotlight not started; it needs native code.
- [x] S67b Local notifications and locally driven Live Activities; test WidgetKit extension signing separately. Do not require remote APNs or remote Live Activity updates. Preserve Bark for GitHub/Jericho notifications.
- [x] S61 Investigate BGContinuedProcessingTask, BGProcessingTask, background URLSession and short-running background extensions; document iOS version, lifecycle, signing and entitlement constraints. Prefer CPU work; background GPU access remains conditional on provisioning/device validation.
- [x] S62 Implement persistent background job identity, progress, cancellation, expiration, checkpoints, results and recovery.
- [~] S63 Implement eligible user-initiated native background processing; never promise indefinite WebView or RN JS execution or unrestricted scheduling.
- [~] S64 Native background file transfers, including progress, recovery and system-managed URLSession behavior; document force-quit limits.
  - 0.68.0 device report (iOS 27.2.1) passed 8/8. Unverified: S63 scheduled (not forced) runs, interruption during transfer.
- [~] S68-C Build/validate gate C: test actual SideStore signing with share/widget extensions, App Intents, deep links, local notifications/activities, Spotlight and background transitions, interruptions, cancellation and recovery. If optional extensions cannot be signed, retain the last working core build, document the blocker and seek a scope decision before advancing.

### Phase D — Networking and developer tools

Build gate D — networking and developer tools IPA.

- [~] N-D01 Improve HTTP and WebSocket clients, including streaming, cancellation, timeouts, redirects and per-app network permission enforcement.
  - 0.83.0 report (iOS 27.2.1): stream, WebSocket and open network passed; cancellation and redirect modes not checked.
  - 0.72.0: `host.stream`, `host.socket`, redirect modes and 120 s timeouts written (`src/stream.ts`). JS only; device checks pending.
- [~] N-D02 Local network discovery and connectivity monitoring, with explicit user permissions and platform constraints.
  - 0.71.0: status and Bonjour discovery written (`modules/adhd-radio`); no change events yet. Build and device checks pending.
  - 0.71.2 report (iOS 27.2.1): status and discovery passed on iPhone.
- [~] N-D03 SSH and SFTP using maintained compatible libraries; validate host keys and keep credentials in secure host storage.
  - 2026-12-30: Jericho wants SSH and declined Citadel. russh approved.
  - 0.74.0: `host.ssh.exec` written (`modules/adhd-ssh`); exec passed on iPhone (0.74.1 report).
  - 0.75.0: SFTP written; build and device check pending.
  - 0.75.0 report (iOS 27.2.1): SFTP and SSH command passed on iPhone.
  - 0.83.0 report (iOS 27.2.1): both passed again.
- [~] N-D04 Native Git operations via maintained compatible implementations; scope filesystem access and credentials, avoid spawning arbitrary executables.
  - 0.76.0: `host.git` written (libgit2, http/https). Linux end-to-end test passed; IPA build and device check pending.
  - 0.83.0 report (iOS 27.2.1): clone, commit and push passed; pull not checked.
- [~] N-D05 Remote MCP connectivity with supported transports, authentication, tool discovery and per-app authorization; use TypeScript when sufficient.
  - 0.78.0: `host.mcp` tools written in TypeScript; no OAuth; device check pending.
  - 0.83.0 report (iOS 27.2.1): tool listing passed (4 tools); calls not checked.
- [~] N-D06 Bluetooth Low Energy scanning, connection, data exchange and lifecycle/permission handling.
  - 0.71.0: central role, foreground only, written (`modules/adhd-radio`). Build and device checks pending.
  - 0.71.2 report (iOS 27.2.1): scan, connect and read passed on iPhone; write and subscribe not device-checked.
- [ ] S68-D Build/validate gate D: test physical device networking, local network, transfers, SSH/SFTP, Git, MCP, BLE and permission denial/revocation; do not depend on paid services.

### Phase E — Runtime and UI expansion

Build gate E — runtime and UI IPA.

- [ ] N-E01 Audit and improve existing JavaScript runtime, TypeScript/TSX transpilation and WebAssembly execution. Preserve working runtime behavior; no new JIT-dependent engine or runtime replacement without evidence and approval.
- [ ] N-E02 Worker/off-thread execution where supported; maintain isolation, cancellation, bounded resources and safe messaging. Benchmark before changing the runtime architecture.
- [ ] N-E03 120 Hz rendering validation, memory/performance diagnostics and profiling of real micro-app workloads. Do not promise fixed 120 FPS.
- [ ] N-E04 Expand existing native component rendering, WKWebView integration and the web-to-native messaging bridge; address known runtime/permission gaps with regression tests.
- [~] N-E05 Native menus, context menus, drag and drop and rich text editing.
  - 0.77.0: SwiftUI menu and context menu written; device check pending. Drag and drop and rich text not started.
  - 0.78.0: drag to reorder within one list written; cross-view drag and rich text not started.
  - 0.83.0 report (iOS 27.2.1): menus, slider, reorder, rich text and drag and drop passed. Preview of a drop failed (PLAN F-1).
- [~] N-E06 Native image processing and native charts; use maintained compatible APIs/libraries and avoid unnecessary duplicate rendering engines.
  - 0.78.0: SwiftUI charts written; image processing not started.
  - 0.83.0 report (iOS 27.2.1): charts passed; image processing failed (PLAN F-2).
- [ ] S68-E Build/validate gate E: test scripts and micro-app runtime compatibility, UI responsiveness, graphics, resource limits, cancellation and memory/performance measurements on physical iPhone.

### Cross-phase completion

- [ ] S68 Confirm all B–E build gates have validated compatible IPA identities and physical-device results, including foreground/background transitions, interruption, expiration, cancellation and recovery wherever applicable.
- [ ] S69 Document unsupported capabilities, fallback behavior, signing limitations, device compatibility, and the public SDK reference. Record blocked optional features with explicit scope decisions; don't claim paid or unverified features work.

Additional candidates (not mandatory gates): PDFKit, Vision OCR/image recognition, Core ML, AVFoundation audio, Speech/text-to-speech, Contacts, EventKit, Accelerate, MapKit, Quick Look and QR/barcode scanning. Evaluate concrete use cases and free-account compatibility before adding to an implementation batch; include selected compatible native features in the relevant planned phase rather than generating speculative dependencies.

Acceptance: Native SDK capabilities are permission-controlled, discoverable, documented, tested, and resilient to iOS lifecycle restrictions. Each phase is validated before advancing. Default to local-first and free Apple account compatibility; defer remote push, remote Live Activity updates and private iCloud container entitlements unless explicitly approved.
