# T-01 — Agent utility regression failures (2026-12-30)

## Scope and attribution

This is a tooling-failure record for [T-01](../TESTS/T-01.md), not an additional failed Claude usage-window test. T-01 remains a valid experimental observation with confounding tool defects. Do not deduct the same failures from Claude's reasoning, execution and delivery categories independently; report avoidable work separately where directly visible.

Evidence: user-supplied `T-01.md` full Claude export (2026-12-30); isolated verification against `claude-agent-tools-T01-audit.zip` (six original agent utilities and installer template; candidate minimal fixes and unit tests). Dropbox: `/Claude/Repositories/adhdmaxx/claude-agent-tools-T01-audit.zip`.

## Confirmed root causes

| ID | Tool | Observed failure | Cause | Impact on T-01 |
| --- | --- | --- | --- | --- |
| F-01 | `agent-check.py` | No-argument invocation returns argparse `invalid choice: "['test', 'typecheck']"` | `nargs='*'`, `choices` and list-valued default interact incorrectly | Claude could not use the concise default automated validation wrapper; used manual checks |
| F-02 | `agent-check.py` | Duplicate check arguments are run repeatedly rather than deduplicated | No normalization of repeated positional values | Confirmed by isolated test; no claim it occurred in T-01 |
| F-03 | `agent-patch.py` | Installer template not found; `--dry-run` and patch generation fail | Script expects `tools/agent/templates/apply.mjs`; actual T-01 export contains `apply.js` | Claude generated its own patch installer instead of using the provided deterministic tool |

F-03 produced **two failing tests**, not two independent root defects. `cexport` missing from the provided AGENTS.md command was a **stale export/version difference**, not a utility defect or evidence Claude ignored the file. Later repository exports may already contain the fixed template; do not apply this finding indiscriminately.

## Reproduced isolated test results

Run from extracted audit ZIP root:

```sh
AGENT_VARIANT=original python3 -m unittest discover -s tests -v
AGENT_VARIANT=candidate python3 -m unittest discover -s tests -v
```

| Variant | Results | Failing test names |
| --- | --- | --- |
| original | 9 passed / 13; 4 failed | `test_default_runs_test_and_typecheck`, `test_duplicates_execute_once`, `test_dry_run_can_find_installer_and_changes`, `test_patch_builds_verifiable_zip` |
| candidate | 13 passed / 13; 0 failed | None |

The original test failures and corrected candidate pass were independently reproduced on 2026-12-30. Fixture tests use temporary Git repositories and mocked `npm`; they do **not** establish real application validation, Node installer dry-run/application on an external checkout, native compilation, or physical-device correctness.

## Candidate remedies (tested in isolation, not deployed by this log)

- F-01/F-02: normalize CLI check arguments after `parse_args`, defaulting to `test typecheck`, validate allowed names and deduplicate while preserving order.
- F-03: name the shipped installer template `tools/agent/templates/apply.mjs`, matching `agent-patch.py` and AGENTS.md.
- Audit other four tools and the installer against real repository workflows before attributing efficiency gains.
- Establish an explicit six-tool smoke-test gate before the next **controlled** optimized test (T-02).

## Research notes

Correction after the command audit: only `agent-version.py` has visible proof of success; `agent-init.py` was requested but its output is not visible. `agent-check.py` failed. `agent-context.py` and `agent-checkpoint.py` were not observed as executed; **not using a tool does not establish a defect**. Manual context retrieval, reruns and installer construction should be assessed in the full T-01 command audit with source evidence and scope/validation requirements, not automatically counted as wasted effort.

**Status:** Reproduced; candidates passed isolated tests; full workflow verification pending. Command audit: [T-01](../TESTS/T-01.md). No application code or agent tools are changed by this documentation commit.
