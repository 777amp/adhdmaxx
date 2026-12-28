# ADHDMaxx — Roadmap 2: Scripts and micro-application architecture

Baseline: 0.53.3.

Prerequisite: Roadmap-1.md.

Next roadmap: Roadmap-3.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## 1 — Scripts and micro-application architecture

- [ ] S10 Define scripts and micro-applications as distinct execution types sharing the SDK and underlying runtime infrastructure.
- [ ] S11 Standardize package manifests, identifiers, entry points, versions, permissions, dependencies, assets, and execution requirements. Preserve compatibility with existing packages.
- [ ] S12 Implement distinct execution lifecycles: scripts execute tasks and return results; micro-applications provide persistent interactive sessions.
- [ ] S13 Separate scripts and micro-applications within the workspace using existing design conventions. Avoid unrelated workspace redesign.
- [ ] S14 Implement standardized script inputs, outputs, arguments, execution logs, exit status, cancellation, and progress reporting.
- [ ] S15 Implement permission-controlled script invocation from micro-applications, including argument validation, result handling, cancellation, recursion protection, and execution limits.
- [ ] S16 Establish lifecycle events, suspension, resumption, termination, state persistence, and recovery contracts for both execution types.

Acceptance: Scripts and micro-applications can be installed, identified, executed, managed, and tested independently while sharing common infrastructure.
