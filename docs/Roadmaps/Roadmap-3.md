# ADHDMaxx — Roadmap 3: SDK consolidation and public contracts

Baseline: 0.53.3.

Prerequisite: Roadmap-1.md.

Next roadmap: Roadmap-2.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## 2 — SDK consolidation and public contracts

- [ ] S20 Consolidate existing developer-facing capabilities into a coherent, versioned public SDK. Preserve functional implementations wherever possible.
- [x] S21 Standardize API naming, asynchronous behavior, return values, error contracts, capability detection, and unsupported-operation handling.
- [x] S22 Consolidate filesystem, workspace, storage, preferences, secrets, and data persistence APIs.
- [x] S23 Consolidate networking, HTTP requests, authentication helpers, connectivity handling, and request cancellation APIs.
- [x] S24 Consolidate native UI, HTML, React/TSX, navigation, dialogs, reusable components, theming, and accessibility APIs.
- [ ] S25 Consolidate execution, lifecycle, logging, progress, cancellation, inter-script communication, and event APIs.
- [ ] S26 Consolidate JavaScript, TypeScript, module loading, WebAssembly, and supported runtime interoperability APIs.
- [ ] S27 Standardize permission declarations, capability discovery, permission requests, enforcement, revocation, and permission-related errors.
- [ ] S28 Establish complete TypeScript declarations, manifest schemas, SDK version metadata, compatibility policies, and deprecation mechanisms.
- [ ] S29 Implement compatibility adapters and migration handling for existing packages. Do not break existing micro-applications unnecessarily.

Acceptance: Public SDK interfaces are documented, typed, consistently implemented, versioned, and independently testable.
