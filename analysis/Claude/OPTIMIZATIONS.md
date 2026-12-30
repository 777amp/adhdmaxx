# Optimization register

Baseline: [PRE-01](PRE-OPTIMIZE/PRE-01.md). The six repository CLI utilities exist at the inspected main commit (3192e87). Tool presence is not proof of successful usage or saved tokens. T-01 tests adoption and outcomes.

| ID | Intervention | Baseline evidence | Intended effect / limitation |
| --- | --- | --- | --- |
| T01 | `tools/agent/agent-init.py` | #1–4: repeated startup/context discovery | Initialize once; identify current state without automatically reading full roadmaps. Read task-relevant contracts separately. |
| T02 | `tools/agent/agent-check.py` | #7, #10–12, #14–16, #19, #23 | Compact test/typecheck output, retained logs and nonzero failures. Default runs both checks; does not automatically select focused tests or replace external/device validation. |
| T03 | `tools/agent/agent-version.py` | #10–11, #14, #19, #23 | Centralize mechanical version synchronization, preview changes. Canonical release notes and substantive SDK/test changes still need human/agent edits. |
| T04 | `tools/agent/agent-patch.py` | #11–12, #17, #19 | Reuse guarded changed-file ZIP generation. Verify external-stage application separately. Requires valid local Git baseline and installer template. |
| T05 | `tools/agent/agent-context.py` | #2–6, #8–9, #13, #18, #21–22 | Narrow source/doc discovery by symbol, scope and max output. Source remains authoritative; targeted follow-up needed for contracts. |
| T06 | `tools/agent/agent-checkpoint.py` | #10–11, #14, #19, #23 | Record progress, evidence and pending device checks in local ledger; avoids manual status reconstruction. Does not establish evidence itself; update canonical docs separately. |
| T07 | Clean-export Go binary (host-side) | #1 export unpack/inventory | Exclude irrelevant export material; reduce transfer and accidental context exposure. User reports completed. Binary runs on host, not Claude sandbox or iPhone. No measured model benefit yet. |
| T08 | Cumulative patch mode (situational) | #17 and user request to combine releases | Existing T04 `--base` supports one chosen baseline. Multiple starting release compatibility requires explicit verification; do not claim it automatically supports every intermediate version. Only use upon explicit request. |

## Adoption examples

Run from repository root. Agents should use CLI help and targeted source inspection only when troubleshooting, not read every implementation each session.

```sh
python3 tools/agent/agent-init.py
python3 tools/agent/agent-context.py "readChunk" --scope src sdk --max-chars 8000
python3 tools/agent/agent-check.py
python3 tools/agent/agent-version.py --fix --dry-run
python3 tools/agent/agent-checkpoint.py list
python3 tools/agent/agent-patch.py --dry-run
```

Use `--feature` for feature version bumps and `--base BASE_COMMIT` for explicitly requested cumulative packaging. Replace examples with the actual task, checkpoint, baseline, and validation. See AGENTS.md for full usage and gates.

### Known readiness issue

At inspected commit 3192e87, the tracked template is `tools/agent/templates/apply.js` while agent-patch.py expects `tools/agent/templates/apply.mjs`. The user intends to rename it. Until the actual test input is verified fixed, patch generation may fail with an installer-template error. This analysis does not change the tool or assume the correction happened.

## Further improvements to evaluate, not implemented here

- Prevent contract drift: update permission defaults, fixtures, SDK types and reference docs together. #10 and #23 exposed inconsistent expectations. This is not solved automatically by context or checkpoint tooling.
- Validate touched files early when a large edit script makes syntax mistakes more likely (#14); keep mandatory final checks intact.
- Resolve native versus JS scope before expensive exploration if the request is ambiguous (#20). Distinguish user redirection from agent-caused waste.
- Reuse baseline snapshots and dependency installations only when compatible and available; preserve clean-stage validation.
- Retain only relevant skills/context; disable overlapping generic instructions where appropriate. Record actual configuration at test time.

## Experiment status

| Intervention | Implementation status | Verified efficiency outcome |
| --- | --- | --- |
| T01–T06 | Present in repository | Pending |
| T07 | User reports complete | Pending |
| T08 | Single-base capability present; optional | Pending / not applicable unless requested |

Do not mark any intervention successful until a result transcript provides evidence.
