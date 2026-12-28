# ADHDMaxx — Product Roadmap v3

Baseline: 0.55.1. Implementation and validation status must be reconciled against the current codebase.

Goal: A polished, extensible, iPhone-first Scriptable replacement providing independently installable micro-applications, executable scripts, a stable developer SDK, and extensible native capabilities.

Primary focus: SDK architecture, runtime reliability, execution capabilities, compatibility, and micro-app development.

Status: [x] implemented and evidenced; [~] partial or awaiting verification; [ ] pending. Record automated and physical-device validation separately.

Complete 2–3 related checkpoints per patch batch, in order unless a documented dependency justifies otherwise.

## Roadmap index

Priority before any other patch: P-L01–P-L05 at the top of `docs/Roadmaps/Roadmap-7.md`.

Active roadmap: `docs/Roadmaps/Roadmap-6.md`.

| Roadmap | Phase | Requires | Status |
|---|---|---|---|
| [Roadmap-1.md](Roadmaps/Roadmap-1.md) | Transition and SDK baseline | Baseline | Done |
| [Roadmap-3.md](Roadmaps/Roadmap-3.md) | SDK consolidation and public contracts | Roadmap-1 | Done |
| [Roadmap-2.md](Roadmaps/Roadmap-2.md) | Scripts and micro-application architecture | Roadmap-3 | Done |
| [Roadmap-4.md](Roadmaps/Roadmap-4.md) | Runtime reliability and execution | Roadmap-2 | Done |
| [Roadmap-5.md](Roadmaps/Roadmap-5.md) | SDK testing and compatibility | Roadmap-4 | Done |
| [Roadmap-6.md](Roadmaps/Roadmap-6.md) | Phase A — Native development foundation | Roadmap-5 | Active (device validation) |
| [Roadmap-7.md](Roadmaps/Roadmap-7.md) | Phases B–E — Filesystem/compute, iOS integration, networking/developer tools, runtime/UI | Roadmap-6 | Pending |
| [Roadmap-8.md](Roadmaps/Roadmap-8.md) | Developer SDK distribution and documentation | Roadmap-7 | Pending |
| [Roadmap-9.md](Roadmaps/Roadmap-9.md) | Micro-app ecosystem and iterative expansion | Roadmap-8 | Pending |
| [Roadmap-10.md](Roadmaps/Roadmap-10.md) | Deferred product refinements and inherited checkpoints | Roadmap-9 | Pending |
| [Roadmap-11.md](Roadmaps/Roadmap-11.md) | Stable platform release | Roadmap-10 | Pending |

Native build cadence: one planned manually dispatched IPA and physical-device validation gate per phase (A–E); reuse the installed compatible IPA for JS-only phases. Complete multiple small patch batches before each build. Free Apple account + SideStore by default; external notifications remain with Bark. See Roadmap-6.md for the shared build policy.

Roadmap-10 has an inherited release dependency: R64 is closed by S106 in Roadmap-11. Track it as awaiting release closure while executing Roadmap-11; do not mark it complete early.

Read only the active roadmap during routine implementation. Shared rules belong in AGENTS.md.