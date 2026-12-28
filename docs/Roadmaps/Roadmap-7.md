# ADHDMaxx — Roadmap 7: Native SDK expansion

Baseline: 0.53.3.

Prerequisite: Roadmap-6.md.

Next roadmap: Roadmap-8.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## 6 — Native SDK expansion

- [ ] S60 Establish a consistent native-module bridge architecture, capability detection, permission enforcement, and Expo Go fallbacks.
- [ ] S61 Investigate iOS background execution APIs, including BGContinuedProcessingTask, BGProcessingTask, background URLSession, and short-running background task extensions. Document platform, signing, entitlement, and runtime constraints.
- [ ] S62 Implement a persistent background job manager with job identity, progress, cancellation, expiration handling, checkpointing, results, and recovery.
- [ ] S63 Implement supported native background execution for eligible user-initiated operations. Do not assume WebView or React Native JavaScript continues indefinitely in the background.
- [ ] S64 Implement native background file transfers and expose supported capabilities through the SDK.
- [ ] S65 Expand native filesystem and document-picker capabilities within iOS sandbox and security-scoped access restrictions.
- [ ] S66 Expand Apple Shortcuts and App Intents integration for installed scripts and supported micro-app operations.
- [ ] S67 Evaluate native notifications, Live Activities, share-sheet integration, and other capabilities based on demonstrated application requirements.
- [ ] S68 Validate native capabilities on physical iPhone, including foreground/background transitions, interruption, cancellation, expiration, and recovery.
- [ ] S69 Document unsupported capabilities and maintain graceful degradation in environments without the required native modules.

Acceptance: Native SDK capabilities are permission-controlled, discoverable, documented, tested, and resilient to iOS lifecycle restrictions.
