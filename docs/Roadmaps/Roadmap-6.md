# ADHDMaxx — Roadmap 6: Native development build migration

Baseline: 0.53.3.

Prerequisite: Roadmap-5.md.

Next roadmap: Roadmap-7.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## Phase A — Native development foundation

Build gate A — first standalone development IPA.

- [x] S50 Audit Expo configuration, existing native dependencies, iOS requirements, signing constraints, and development-build compatibility.
- [x] S50a Verify and remediate relevant security, permission and runtime findings from `analysis/consolidated/` against current source; reject stale or irrelevant findings with evidence. Do not rerun AI review as a prerequisite.
- [x] S51 Establish a permanent iOS bundle identifier, install a compatible `expo-dev-client`, preserve Expo Go where practical, and configure reproducible native generation with versioned app config and config plugins. Approve identifier and native changes before implementation.
- [x] S51a Create the manually dispatched `.github/workflows/build-ios.yml` workflow: standard arm64 `xcode-27` runner, initially Xcode 27.2 subject to availability and compatibility, SDK-compatible Node, locked npm install, Expo prebuild, CocoaPods and device Debug compilation with signing disabled. Package an unsigned IPA with `Payload/*.app`, verify structure, publish IPA and build metadata (commit, versions, native-input fingerprint, checksum). Use dependency caching where safe and measured; prefer compatible precompiled dependencies, no simulator build. Bound runtime, use least privileges, prevent duplicate concurrent builds, and send Bark completion only. Never place signing credentials or private server configuration in the public artifact.
- S54 Dropped (user decision): no data export or migration needed.
- [~] S52 Build gate A: produce IPA, install/sign with SideStore, launch on physical iPhone, verify Metro over Tailscale and Fast Refresh, and verify development tooling. Keep Expo Go available until migration is safe. Do not alter the existing server/service without explicit authorization.
- [~] S53 Validate existing micro-applications, scripts, storage, networking, JS/TS/TSX/WASM execution, rendering, permissions and migration on the development build.
- [~] S55 Record the validated native baseline, IPA build identity, device results and unresolved limitations before expanding native SDK functionality.

Baseline record (S55): 0.56.0 unsigned Debug IPA, bundle `com.777amp.adhdmaxx`, built by GitHub Actions and installed on iPhone (user report, 0.56.1). Commit, fingerprint and checksum are in that run's `build.txt`. Pending: S52 Metro/Reload/Fast Refresh and S53 device checks (Settings > Testing).

Acceptance: ADHDMaxx runs as its own development application on iPhone, retains live JavaScript/TypeScript development, and preserves existing supported functionality.

## Build policy (all native phases A–E)

Exception (approved 2026-12-28): 0.61.0 builds an early IPA to test S66 before the rest of Phase C.

- One planned manual IPA build and physical-device validation gate at the end of each phase. Multiple 2–3-checkpoint implementation patch batches may precede that gate; do not rebuild for each patch or feature.
- Run lint, typecheck, tests and Expo dependency checks on Jericho before dispatch. GitHub macOS is for native generation, native compilation, packaging and build diagnostics, not redundant routine JS review.
- JS/TS/TSX-only changes use Metro/Fast Refresh. If a phase has no native input changes, reuse the last compatible installed IPA and still perform the phase's device validation; an extra IPA build is unnecessary. Rebuild for changes to native Swift/modules, native dependencies, extensions, config plugins, entitlements or native-affecting app configuration. Do not silently reuse incompatible cached native outputs.
- Build failures may require targeted corrective builds; do not mark the gate passed until signing, installation and device checks succeed. Report build/compile checks and physical-device results separately.
- Default to free Apple account + SideStore, one stable application identity, local notifications and local Live Activities. Keep Bark for external notifications. Explicitly approve any paid entitlement or substantial new dependency before introducing it.
- Native code uses existing Expo libraries first; use local Expo Swift modules where needed and versioned config plugins to reproduce generated iOS configuration. Do not rely on manual edits to generated native files.
- Maintain the public SDK, permission boundaries, capability discovery and graceful Expo Go fallback. Every native SDK addition must update public types, docs, reference, compatibility and tests.

Do not alter Expo services, server configuration, credentials, or signing accounts without explicit authorization.
