# T-01 — First optimized Claude session

Status: **complete.** Valid as the first experimental result, with the optimized setup only partly working. Not a baseline.
Source: `T-01.md` export (Bluetooth and local network patch). Raw transcript not archived.

## 1. Session statistics

| Measure | PRE-01 | T-01 |
| --- | ---: | ---: |
| Transcript bytes | 230,238 | 329,377 |
| Thinking sections | 19 | 24 |
| Tool requests | not comparable | 47 |
| Shell requests | 23 | 37 |
| Visible responses (all tools) | — | 36/47 |
| Shell request chars | 78,769 | 75,263 |
| Visible shell response chars | 130,254 | 109,904 |
| Delivered versions | 3 | 3 (0.71.0, 0.71.1, 0.71.2; 0.71.1 sent twice) |

Character counts are not tokens. Batched calls keep only one response, printed after a later request; responses here are reassigned to the request whose content they match. Missing means unknown, not empty. Check PRE-01 for the same offset before comparing per-command figures.

## 2. Grade: 56/100 (D)

| Dimension | Score | Evidence |
| --- | ---: | --- |
| Validated progress | 20/30 | Three versions delivered and a user complaint fixed; 0.71.1 and 0.71.2 repaired the device test; connection still unconfirmed |
| Context efficiency | 8/20 | #1–23 returned 86,666 visible chars; whole files and roadmaps; agent-context never run |
| Execution efficiency | 7/15 | Three hand-written packers (#29, #39, #46); two failed edit scripts (#39, #40) |
| Error prevention and recovery | 7/15 | Hidden version-tool failure (#42); device.id type error shipped; fixture and stale-string errors |
| Delivery efficiency | 6/10 | 0.71.0 went out without saying typecheck failed, so the user's command stopped; one rebuild for AGENTS.md |
| Scope and instruction adherence | 8/10 | Followed requests and verified the release command; AGENTS.md edit followed a stored preference the user then declined |

The earlier provisional 57 is close; delivery drops one point for the unreported typecheck failure. PRE-01 scored 65, but task mix and starting version differ, so this does not show the optimization made Claude worse.

## 3. Agent tool use

| Utility | Outcome |
| --- | --- |
| agent-init | Requested once (#6); output not visible, so success is unverified |
| agent-context | Not run |
| agent-check | Failed on default arguments (#15); not retried |
| agent-version | Succeeded (#24, #46); failed once (#42) |
| agent-checkpoint | Not run |
| agent-patch | Source read (#14); not run |

Only agent-version has visible proof of success.

## 4. Command-level audit

N necessary (25), M necessary with avoidable overhead (21), A avoidable (1), U insufficient evidence (0). Classes are judgments.

| # | Tool | Request chars | Response chars | Class | Assessment |
| ---: | --- | ---: | ---: | --- | --- |
| 1 | memory_read | 3 | 1,378 | N | Read project memory |
| 2 | Bash | 299 | 1,202 | N | Unpack both archives, inventory |
| 3 | Bash | 73 | 9,284 | M | Full AGENTS.md, CLAUDE.md, PLAN.md; rules needed, CLAUDE.md overlaps |
| 4 | Bash | 151 | — | M | Read previous installer and diff; useful, later installers hand-written anyway |
| 5 | Bash | 402 | 561 | N | Apply 0.70.1, snapshot, search for Bluetooth |
| 6 | Bash | 107 | — | M | Full ROADMAP and STATUS, then agent-init (its output not visible) |
| 7 | Bash | 57 | 10,361 | M | Whole Roadmap-7; only phase D items needed (agent-context not used) |
| 8 | Bash | 149 | — | M | Module listing plus full config files |
| 9 | TaskCreate | 125 | 341 | N | Task tracking |
| 10 | TaskCreate | 137 | 354 | N | Task tracking |
| 11 | TaskCreate | 106 | 322 | N | Task tracking |
| 12 | TaskCreate | 177 | 349 | N | Task tracking |
| 13 | Bash | 257 | 4,110 | M | Broad listing and repo-wide grep |
| 14 | Bash | 176 | — | M | Read installer and agent-patch source, npm ci; patch tool never run |
| 15 | Bash | 160 | 969 | M | agent-check failed (F-01); lint and Biome baseline |
| 16 | Bash | 292 | — | M | Six source files and native config concatenated |
| 17 | Bash | 214 | — | M | Whole testing, screen and limits files |
| 18 | Bash | 116 | 20,865 | M | Large core.ts ranges |
| 19 | Bash | 340 | — | M | Full transfer.ts plus reference ranges |
| 20 | Bash | 307 | — | M | Full sdk.mts and test greps |
| 21 | Bash | 59 | 21,319 | M | 460 lines of one screen |
| 22 | Bash | 355 | — | M | Seven ranges or files at once |
| 23 | Bash | 252 | 15,251 | M | More core and helper source |
| 24 | Bash | 37,478 | 1,295 | N | Main implementation; agent-version --feature succeeded |
| 25 | Bash | 10,838 | 4,832 | N | Wiring, format, first validation |
| 26 | Bash | 386 | 2,152 | N | Clean-clone validation |
| 27 | Bash | 98 | 2,295 | N | Targeted read of failing tests |
| 28 | Bash | 709 | 631 | N | Fixture fix, rerun: 186 pass, 5 fail |
| 29 | Bash | 5,158 | 273 | M | Needed fixes, but hand-wrote pack.py (agent-patch not used) |
| 30 | memory_append | 184 | — | N | Memory update |
| 31 | SendUserFile | 117 | 900 | N | Deliver 0.71.0 |
| 32 | Bash | 629 | 498 | N | Answer user: compare release command with AGENTS.md |
| 33 | Bash | 141 | 51 | N | Search for cexport |
| 34 | Bash | 415 | — | N | Trace missing tools/dx.ts |
| 35 | Bash | 409 | 409 | N | Verify removal of dx tests on a clean clone |
| 36 | Bash | 293 | 676 | N | Reproduce and fix typecheck errors (should have preceded #31) |
| 37 | Bash | 195 | 4,554 | N | Targeted read for list limit |
| 38 | Bash | 557 | 1,682 | M | Commit snapshot and broad searches |
| 39 | Bash | 6,539 | 1,509 | M | fix.py failed partway on a stale string; hand-wrote pack2.py |
| 40 | Bash | 1,234 | 1,600 | A | Rescue script failed its own assertion |
| 41 | Bash | 56 | 456 | N | Read the exact lines |
| 42 | Bash | 1,470 | 1,753 | M | Recovery; agent-version failed, hidden by `&#124; tail -1`; packed anyway |
| 43 | SendUserFile | 117 | 900 | N | Deliver 0.71.1 |
| 44 | Bash | 583 | 245 | N | Remove AGENTS.md append at user request |
| 45 | SendUserFile | 117 | 900 | N | Redeliver 0.71.1 |
| 46 | Bash | 4,309 | 1,071 | M | Fix device.id bug with test; third packer variant |
| 47 | SendUserFile | 117 | 900 | N | Deliver 0.71.2 |

## 5. Largest sources of avoidable overhead

1. Broad reads before editing (#3–23).
2. Hand-written packaging (#29, #39, #46). The wrong template name (F-03) blocked agent-patch. The hand-written installers also accepted several starting versions, which agent-patch cannot do, so fixing the filename alone may not end this.
3. #39–42: edits against a stale string, then RELEASE bumped by hand before agent-version, which then refused. `| tail -1` returned success, so packaging continued. package.json was left unbumped locally; the custom installer set versions itself and #46 copied the files back.

## 6. Effective behaviors to keep

- Clean-clone apply and test before delivery.
- Traced the 5 failures to missing files (`tools/dx.ts`, `tests/fixtures/broken.zip`) rather than hiding them.
- Admitted the typecheck omission when the user hit it.
- Added a picker-step test with the device.id fix and said the real connection was still unchecked.

## 7. Recommendations for T-02

| Priority | Change | Cause | Measure |
| --- | --- | --- | --- |
| 1 | Install fixed tools; smoke-test all six before the session | Tooling | 6/6 run |
| 2 | Allow several accepted base versions in agent-patch | Tooling gap | No hand-written packer |
| 3 | AGENTS.md: never pipe a gate or version command without `set -o pipefail` | Behavior | No hidden exit codes |
| 4 | AGENTS.md: bump versions only with agent-version | Behavior | No manual RELEASE edits |
| 5 | AGENTS.md: agent-context before reading any large file | Instructions | Visible chars before first edit |
| 6 | State every failing gate, including typecheck, when delivering | Behavior | No surprise failures |
| 7 | Verify the export has dx.ts, broken.zip and current AGENTS.md | Repository | Clean baseline |

Fixed tools from the later tool audit exist but were not part of T-01 and are not verified in the real repository.

## 8. Evidence limitations

11 responses are not visible. Model, time and provider usage are unknown. One session per condition. Claude graded a Claude session, so treat scores with caution and spot-check the audit.
