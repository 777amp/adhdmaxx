# ADHDMaxx — Roadmap 5: SDK testing and compatibility

Baseline: 0.53.3.

Prerequisite: Roadmap-4.md.

Next roadmap: Roadmap-6.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## 4 — SDK testing and compatibility

- [x] S40 Establish an SDK capability matrix distinguishing implemented, partial, unsupported, experimental, and native-build-dependent capabilities.
- [x] S41 Add automated contract tests for every public SDK API, including invalid arguments, permission failures, unsupported operations, cancellation, and recovery.
- [x] S42 Add JavaScript, TypeScript, TSX, WebAssembly, module-loading, and runtime interoperability fixtures.
- [x] S43 Add independently installable reference scripts and micro-applications covering native UI, HTML, React/TSX, networking, storage, filesystem, secrets, events, and reusable components.
- [x] S44 Add package installation, update, rollback, uninstall, integrity, identity, permission, and data-preservation regression tests.
- [x] S45 Add runtime isolation, resource exhaustion, cancellation, lifecycle, and failure-recovery tests.
- [x] S46 Expand Settings > Testing with categorized SDK diagnostics, exact device instructions, expected results, and exportable reports.
- [x] S47 Establish backward compatibility tests against existing packages and supported manifest/SDK versions.
- [~] S48 Complete physical iPhone validation of SDK capabilities and record actual results separately from automated tests.

Acceptance: Every supported public capability has appropriate test coverage, reproducible examples, and clearly recorded validation status.
