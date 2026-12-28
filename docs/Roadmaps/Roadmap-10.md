# ADHDMaxx — Roadmap 10: Deferred product refinements and inherited checkpoints

Baseline: 0.53.3.

Prerequisite: Roadmap-9.md.

Next roadmap: Roadmap-11.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

## 9 — Deferred product refinements and inherited checkpoints

Preserve existing completed functionality as the regression baseline. Reconcile these inherited checkpoints against the current implementation before marking them complete.

- [~] R10 Complete physical iPhone validation of existing workspace layouts.
- [~] R13 Evaluate direct drag-and-drop and optional dock functionality only if justified by actual usability requirements.
- [~] R50 Complete native, HTML, and React/TSX presentation consistency validation.
- [~] R60 Complete runtime isolation, permission enforcement, package integrity, and resource-limit validation through S27, S33, S44, and S45.
- [~] R61 Complete measured performance optimization through S38.
- [~] R62 Complete physical-device UX, accessibility, persistence, and documentation validation through S48, S53, and S68.
- [ ] R63 Complete standalone iOS development build and SideStore validation through Phase 5.
- [ ] R64 Publish a stable baseline after release validation.

Completed v2 checkpoints remain archived with their original evidence. Do not repeat completed redesigns or replace working implementations without justification.

Unresolved v1 and v2 items must be reconciled against current code and retained in this roadmap or POTENTIAL.md with original IDs and rationale.

**Dependency clarification:** R64 depends on Phase 10 (Roadmap-11.md) release validation. Keep R64 pending and tracked in STATUS.md; after all other required checks in this phase are satisfied, begin Roadmap-11.md. Mark Roadmap-10.md awaiting release closure rather than complete until R64 is evidenced.
