# ADHDMaxx — Roadmap 6: Native development build migration

Baseline: 0.53.3.

Prerequisite: Roadmap-5.md.

Next roadmap: Roadmap-7.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## 5 — Native development build migration

- [ ] S50 Audit Expo configuration, existing native dependencies, iOS requirements, signing constraints, and development-build compatibility.
- [ ] S51 Configure `expo-dev-client` and the appropriate iOS development build process for SideStore installation. Preserve existing Expo Go development workflows where practical.
- [ ] S52 Produce and validate a development IPA, including installation, signing, launch, Metro connectivity, Fast Refresh, and development tooling.
- [ ] S53 Validate existing micro-applications, scripts, storage, networking, JS/TS/TSX/WASM execution, rendering, and permissions within the development build.
- [ ] S54 Document application sandbox differences, data export/import, signing renewal, native rebuild requirements, and upgrade behavior.
- [ ] S55 Establish a validated native development baseline before expanding native SDK functionality.

Acceptance: ADHDMaxx runs as its own development application on iPhone, retains live JavaScript/TypeScript development, and preserves existing supported functionality.

Do not alter Expo services, server configuration, credentials, or signing accounts without explicit authorization.
