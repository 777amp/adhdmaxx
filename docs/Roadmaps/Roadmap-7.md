# ADHDMaxx — Roadmap 7: Native SDK expansion

Baseline: 0.53.3.

Prerequisite: Roadmap-6.md.

Next roadmap: Roadmap-8.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## Priority: package limits and mini-app data (before any other patch)

Requested by Jericho, 2026-12-28. Complete and device-validate these before any other checkpoint, including the rest of S67. Expected to be JS-only; confirm per item and get approval before anything needs a new IPA.

- [~] P-L01 Raise the package limits (`src/pack.ts`): mini-app ZIP 1 MB, unpacked 500 KB, 50 files. Also review the single-file asset limit (500 KB). Import, export, editor messages, SDK docs and tests must agree.
- [~] P-L02 Raise the runtime npm download limit (`src/npm.ts`): 6 MB / 80 files.
- [ ] P-L03 Access data stored by mini apps: browse, view, export and delete each app's stored data from the host (`host.storage`, its files and SQLite database, and any other per-app store). Keep per-app isolation between mini apps. Secrets: list names only unless Jericho asks to show values.
- [ ] P-L04 Support packaged GLB assets: binary import/export, validation and loading inside the guest, offline.
- [ ] P-L05 Allow Web Workers in mini apps. This reverses the S37 decision (`docs/ARCHITECTURE.md`) and covers the worker part of N-E02. Keep the network and permission limits inside workers, and make Stop end them.

0.63.2: provisional P-L01/P-L02 values are in `src/limits.ts`; device checks pending. If launch or saving slows, split the single `library` record per app. Script storage (1 MB) and script file (1 MB, 100 files) quotas are unchanged. For P-L03 to P-L05, measure memory, start time and stalls on iPhone first, then set bounded limits.

## Native phases B–E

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
- [ ] S67 Incoming share extension and outgoing share sheet for text/files; test extension provisioning and App Groups under SideStore before relying on shared containers.
  - 0.62.0: bare test written (`plugins/withShareExtension.js`), approved 2026-12-28. Build, SideStore signing and device checks pending. No App Groups. File sharing and the outgoing sheet are not started.
- [~] S67a Custom URL schemes/deep links (validate untrusted inputs) and Core Spotlight indexing of opt-in nonsecret app content. Use existing schemes first; defer HTTPS Universal Links unless paid entitlement is explicitly approved.
  - 0.61.2: deep links written (`src/links.ts`, `app/+native-intent.ts`), device checks pending. Spotlight not started; it needs native code.
- [ ] S67b Local notifications and locally driven Live Activities; test WidgetKit extension signing separately. Do not require remote APNs or remote Live Activity updates. Preserve Bark for GitHub/Jericho notifications.
- [ ] S61 Investigate BGContinuedProcessingTask, BGProcessingTask, background URLSession and short-running background extensions; document iOS version, lifecycle, signing and entitlement constraints. Prefer CPU work; background GPU access remains conditional on provisioning/device validation.
- [ ] S62 Implement persistent background job identity, progress, cancellation, expiration, checkpoints, results and recovery.
- [ ] S63 Implement eligible user-initiated native background processing; never promise indefinite WebView or RN JS execution or unrestricted scheduling.
- [ ] S64 Native background file transfers, including progress, recovery and system-managed URLSession behavior; document force-quit limits.
- [ ] S68-C Build/validate gate C: test actual SideStore signing with share/widget extensions, App Intents, deep links, local notifications/activities, Spotlight and background transitions, interruptions, cancellation and recovery. If optional extensions cannot be signed, retain the last working core build, document the blocker and seek a scope decision before advancing.

### Phase D — Networking and developer tools

Build gate D — networking and developer tools IPA.

- [ ] N-D01 Improve HTTP and WebSocket clients, including streaming, cancellation, timeouts, redirects and per-app network permission enforcement.
- [ ] N-D02 Local network discovery and connectivity monitoring, with explicit user permissions and platform constraints.
- [ ] N-D03 SSH and SFTP using maintained compatible libraries; validate host keys and keep credentials in secure host storage.
- [ ] N-D04 Native Git operations via maintained compatible implementations; scope filesystem access and credentials, avoid spawning arbitrary executables.
- [ ] N-D05 Remote MCP connectivity with supported transports, authentication, tool discovery and per-app authorization; use TypeScript when sufficient.
- [ ] N-D06 Bluetooth Low Energy scanning, connection, data exchange and lifecycle/permission handling.
- [ ] S68-D Build/validate gate D: test physical device networking, local network, transfers, SSH/SFTP, Git, MCP, BLE and permission denial/revocation; do not depend on paid services.

### Phase E — Runtime and UI expansion

Build gate E — runtime and UI IPA.

- [ ] N-E01 Audit and improve existing JavaScript runtime, TypeScript/TSX transpilation and WebAssembly execution. Preserve working runtime behavior; no new JIT-dependent engine or runtime replacement without evidence and approval.
- [ ] N-E02 Worker/off-thread execution where supported; maintain isolation, cancellation, bounded resources and safe messaging. Benchmark before changing the runtime architecture.
- [ ] N-E03 120 Hz rendering validation, memory/performance diagnostics and profiling of real micro-app workloads. Do not promise fixed 120 FPS.
- [ ] N-E04 Expand existing native component rendering, WKWebView integration and the web-to-native messaging bridge; address known runtime/permission gaps with regression tests.
- [ ] N-E05 Native menus, context menus, drag and drop and rich text editing.
- [ ] N-E06 Native image processing and native charts; use maintained compatible APIs/libraries and avoid unnecessary duplicate rendering engines.
- [ ] S68-E Build/validate gate E: test scripts and micro-app runtime compatibility, UI responsiveness, graphics, resource limits, cancellation and memory/performance measurements on physical iPhone.

### Cross-phase completion

- [ ] S68 Confirm all B–E build gates have validated compatible IPA identities and physical-device results, including foreground/background transitions, interruption, expiration, cancellation and recovery wherever applicable.
- [ ] S69 Document unsupported capabilities, fallback behavior, signing limitations, device compatibility, and the public SDK reference. Record blocked optional features with explicit scope decisions; don't claim paid or unverified features work.

Additional candidates (not mandatory gates): PDFKit, Vision OCR/image recognition, Core ML, AVFoundation audio, Speech/text-to-speech, Contacts, EventKit, Accelerate, MapKit, Quick Look and QR/barcode scanning. Evaluate concrete use cases and free-account compatibility before adding to an implementation batch; include selected compatible native features in the relevant planned phase rather than generating speculative dependencies.

Acceptance: Native SDK capabilities are permission-controlled, discoverable, documented, tested, and resilient to iOS lifecycle restrictions. Each phase is validated before advancing. Default to local-first and free Apple account compatibility; defer remote push, remote Live Activity updates and private iCloud container entitlements unless explicitly approved.
