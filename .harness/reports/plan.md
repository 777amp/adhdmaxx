# Harness plan: ADHDMaxx (2026-12-28)

## Setup
- Project: /home/bool/dexxx/adhdmaxx; branch main; clean at baseline, 0 ahead / 0 behind origin/main.
- Agents detected: Claude Code and Codex. AGENTS.md also names Kilo; include it only as a portable consumer, not as an assumed installed CLI.
- Obsidian: no vault detected. Knowledge root: existing repository docs/ (provisional).
- User-level files: excluded from baseline; never modify without separate approval.
- Mode: diagnose only. No repo instructions, hooks, CI or application source modified.
- Audit scripts: official harness-audit v1.5.2 downloaded to /tmp/harness-audit-adhdmaxx/harness-audit-1.5.2/skills/harness-audit (external to project).

## Baseline
Estimates are file bytes / **4.00 characters per token**; these are static **lower bounds**, not measured session tokens. Plugin/MCP schemas, global user instructions, and hooks are excluded. No fresh-session /context figure supplied.

| Agent | Always-on estimated tokens | Source |
|---|---:|---|
| Claude Code | 3,244 | CLAUDE.md (28) imports AGENTS.md (3,216) |
| Codex | 3,216 | AGENTS.md (3,216) |

Additional docs: 28 documents, about 41,809 estimated tokens **on demand**, not loaded by default. The generated docs/CODEBASE_CONTEXT.md is ~7,119 estimated tokens if read wholesale. Git branch and worktree: clean at baseline; remote-tracking comparison current at time of check.

## Scorecard (provisional, static inspection only)
| Dimension | Score /5 | Evidence |
|---|---:|---|
| Always-on size | 4 | ~3.2k static tokens under 5k default; real /context unavailable |
| Entry file quality | 1 | AGENTS.md 145 lines, 12,882 bytes; includes lengthy issue operations and stale roadmap state |
| Single source of truth | 4 | CLAUDE.md imports AGENTS.md without duplicating its content |
| Progressive disclosure | 2 | Task-specific issue CLI, roadmap state, test UX, patch command all mandatory for every task |
| Knowledge layer | 3 | Existing docs/, roadmap archive, 28k context index; no simple read-when routing |
| Sensors | 2 | Existing npm lint/typecheck/test; no confirmed harness checks; automatic hooks may be counterproductive |
| Cache stability | 1 | AGENTS.md includes mutable active roadmap/checkpoint approval state |
| Runtime health | 2 | Prior user-reported Claude quota exhaustion and redundant exploration, not a fresh reproducible benchmark |
| **Total** | **19/40** | Judgment-based, not independently benchmarked |

## Confirmed findings
1. **Broken mandatory startup path:** AGENTS.md tells agents to read `docs/ISSUES.md`, but this file and `docs/issues/` no longer exist. Its 13-line mandatory issue workflow references outdated tooling and requires baseline checks plus index/validate work on every batch. This is both token overhead and a false obligation.
2. **Unnecessary startup reads:** AGENTS.md mandates reading the full 654-line codebase index, roadmap, STATUS, PLAN and missing ISSUES before implementation, even for a focused bug fix. The 28,539-byte index adds ~7,119 estimated on-demand tokens if read in full.
3. **Stale roadmap pointer:** AGENTS.md identifies Roadmap 6 as active, but PLAN.md defines completed 0.60.4 S65h/i work and Roadmap 7 defines S65. Do not silently rewrite the active pointer without reconciling native gates; remove mutable state from always-on instructions.
4. **Redundant requirements:** Several sections repeat reporting validation, changed files, SDK sync, tests, and mandatory context reads. Some validation policy conflicts with resource-sensitive delivery: baseline before edit, npm run check before ZIP delivery, separate host-side verification command.
5. **Preserve critical specifics:** Exact patch command and layout, version increments, native rebuild approvals, runtime boundaries and SDK contracts, release-specific device test rules. Relocate specialist details to on-demand docs; do not delete them.
6. **Existing useful foundation:** CLAUDE.md is already a tiny @AGENTS.md adapter; docs/ is established; tests/lint/typecheck exist; scripts/context.py already generates a portable code index. No need for an extra autoindex, CLI wrapper, or maintenance platform by default.

## Proposed changes — NOT APPLIED

### Low risk (approve as batch)
| ID | Change | From | To | Est. Claude / Codex always-on savings | Risk |
|---|---|---|---|---:|---|
| L1 | Remove stale references to missing docs/ISSUES.md, docs/issues/, mandatory issue CLI; preserve archival DX guide in docs/tools/DX.md | AGENTS.md lines 8, 38-49 | Keep DX guide on demand | ~550 / ~550 tokens | low |
| L2 | Change mandatory full-index and all-doc startup reads into task-first targeted pointers | AGENTS.md lines 5-10 | 2-3-line navigation guidance | ~100 / ~100 tokens | low |
| L3 | Collapse duplicate reporting, testing and context rules without changing their intent | AGENTS.md lines 24-36, 75-78, 117-145 | Canonical concise rule + optional docs reference | ~200-350 / ~200-350 tokens | low |

### Medium risk (approve each group)
| ID | Change | From | To | Est. Claude / Codex always-on savings | Risk |
|---|---|---|---|---:|---|
| M1 | Make AGENTS.md a 40-70-line concise routing map; keep exact patch command inline; put detailed SDK/device-test/validation policy into existing docs sections or a single focused reference | AGENTS.md | AGENTS.md + docs/ | ~900-1,500 / ~900-1,500 tokens | medium |
| M2 | Move mutable active roadmap status out of AGENTS.md; link the current batch to PLAN.md with an explicit gate check | AGENTS.md Active Roadmap | PLAN.md and docs/ROADMAP.md | ~150-220 / ~150-220 tokens | medium |
| M3 | Make optional large `docs/CODEBASE_CONTEXT.md` a search target; do not regenerate on each change or demand full read. No new tooling. | AGENTS.md mandatory session | Existing scripts/context.py, on-demand | Removes ~7,119 tokens **only for sessions that formerly read whole index**, not startup baseline | medium |

### High risk
None proposed. No plan to modify outside the repository, user-level settings, change app code, add agents, hooks, CI, pre-commit, benchmark suites, new issue trackers, or dependency installation.

## Not changing, and why
- Exact patch application command: user-required delivery contract, not generic advice.
- CLAUDE.md @AGENTS.md: short, portable single-source adaptation.
- Existing lint/test/typecheck commands: already available, no new sensor needed.
- Repo files and archive history: preserve all knowledge; relocate first, never silently delete.

## Approvals
Pending. No apply step executed. Plan is diagnostic only. Actual savings require inspecting the proposed final instruction file, and do not imply runtime improvements.
