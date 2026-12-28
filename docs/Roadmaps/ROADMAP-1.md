# ADHDMaxx — Roadmap 1: SDK Audit and Baseline

Baseline: 0.55.1

Prerequisite: None.

Next roadmap: Roadmap-2.md.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending.

Record automated and physical-device validation separately. Complete 2–3 related checkpoints per patch.

## 1 — SDK Audit and Baseline

- [ ] S00 Verify the current project version, repository structure, SDK architecture, and existing documentation against baseline 0.53.3.
- [ ] S01 Establish the regression baseline. Reconcile existing functionality, completed checkpoints, outstanding issues, and actual automated/device validation evidence.
- [ ] S02 Inventory existing SDK APIs, runtime implementations, native bridges, execution environments, package formats, permissions, storage, rendering systems, and public interfaces.
- [ ] S03 Identify duplicated functionality, inconsistent interfaces, architectural coupling, undocumented capabilities, incomplete implementations, missing tests, and technical debt.
- [ ] S04 Establish SDK architecture documentation defining public APIs, internal implementations, runtime boundaries, native modules, compatibility requirements, and migration strategy.

## Acceptance Criteria

- Existing SDK capabilities are documented and traceable to their implementations.
- Implemented, partial, unsupported, and unverified capabilities are clearly distinguished.
- Architectural weaknesses and SDK gaps are documented with supporting evidence.
- Public SDK interfaces and internal implementation boundaries are identified.
- Existing functionality and user data remain intact.
- No speculative rewrites or unnecessary architectural replacements.

## Implementation Batches

### Batch 1 — Baseline and inventory
- S00 — Verify project baseline.
- S01 — Establish regression baseline.
- S02 — Inventory SDK and runtime capabilities.

### Batch 2 — Architecture and findings
- S03 — Identify architectural weaknesses and SDK gaps.
- S04 — Establish SDK architecture documentation.

## Completion and Progression

Complete the audit before initiating SDK consolidation or architectural replacements.

Follow the implementation, testing, documentation, versioning, and patch delivery requirements in AGENTS.md.

Once all required checkpoints and acceptance criteria are satisfied:

- Mark this roadmap complete in the roadmap index.
- Update STATUS.md with the completed phase and findings.
- Update the active roadmap pointer in AGENTS.md to `docs/roadmaps/Roadmap-2.md`.
- Prepare PLAN.md for the next implementation batch.

Do not advance while required checkpoints remain incomplete or blocked.
``