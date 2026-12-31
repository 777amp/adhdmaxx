# T-02 — Second optimized Claude session

Status: **complete, grade provisional.** Source: `T-02.md` export (“Next native patch after HTTP and WebSocket”), 0.73.1 → 0.75.0.

## 1. Session statistics

| Measure | PRE-01 | T-01 | T-02 |
| --- | ---: | ---: | ---: |
| Transcript bytes | 230,238 | 329,377 | 291,597 |
| Thinking sections | 19 | 24 | 30 (short summaries) |
| Tool requests | not comparable | 47 | 46 |
| Shell requests | 23 | 37 | 34 |
| Visible responses | 21/23 shell | 36/47 | 46/46 |
| Shell request chars | 78,769 | 75,263 | 57,049 |
| Shell response chars | 130,254 | 109,904 | 171,096 |
| Delivered versions | 3 | 3 | 4 (0.73.2, 0.74.0, 0.74.1, 0.75.0) |

All tools in T-02: 58,053 request chars, 206,858 response chars. Do not read the higher shell output as a regression: earlier exports were missing responses. Character counts are not tokens. No subagents. Usage exhaustion is not shown.

## 2. Grade: 75/100 (C)

| Dimension | T-01 | T-02 | Evidence |
| --- | ---: | ---: | --- |
| Validated progress (30) | 20 | 27 | Four patches; 192–193 tests and typecheck pass on 0.74.0 onward; SSH and SFTP tested against a real server; SSH passed on the iPhone. SFTP not built for iOS; 0.73.2 untested (disclosed) |
| Context efficiency (20) | 8 | 10 | Unneeded skill read (#1), broad startup docs (#4–5), agent-context never run, install noise (#22, #39) |
| Execution efficiency (15) | 7 | 11 | No hand-written packers. Verification chain rebuilt by hand (#18, #31–32, #36, #45); gates piped (#28, #31, #36, #42) |
| Error prevention and recovery (15) | 7 | 12 | Failed edit plus stray bump (#15–17) and failed packaging chain (#31), both recovered before delivery |
| Delivery efficiency (10) | 6 | 8 | Cumulative patches checked on each stated base. 0.74.0 shipped with a stale SDK skill, fixed in 0.74.1 only after the user asked about the SDK |
| Scope and instruction adherence (10) | 8 | 7 | Said SSH would be marked dropped when the user only rejected that library; no checkpoint recorded |

T-01 scored 56 and PRE-01 65. The direction is encouraging, but task, starting state and tool health all differ, so this does not isolate the effect of the optimization.

## 3. Agent tool use

| Utility | Outcome |
| --- | --- |
| agent-init | Run once, at #12, not at session start; output cut with `tail` |
| agent-context | Never run |
| agent-check | Worked (#21, #28, #31, #36, #42) |
| agent-version | Worked; one refused downgrade (#16) |
| agent-checkpoint | Only `--help` (#12); nothing recorded |
| agent-patch | Worked for every patch, including several `--base` commits; refused a stray zip (#31) |

Follow-up on T-01 recommendations: tools fixed and multiple bases now work (a six-tool smoke test is not shown). Versions were bumped only through agent-version. The untested 0.73.2 was disclosed. The pipefail and agent-context rules are in AGENTS.md but were **not followed**.

## 4. Command-level audit

N necessary (28), M necessary with avoidable overhead (17), A avoidable (1), U insufficient evidence (0). Classes are judgments.

| # | Tool | Request chars | Response chars | Class | Assessment |
| ---: | --- | ---: | ---: | --- | --- |
| 1 | view | 119 | 15,941 | A | Read file-reading skill (15.9k chars) just to unzip a repo |
| 2 | Bash | 195 | 2,061 | N | Unpack and size inventory |
| 3 | Bash | 47 | 8,156 | N | Full AGENTS.md and CLAUDE.md, as the user asked |
| 4 | Bash | 191 | 11,512 | M | Eight docs at once; AGENTS.md says PLAN, STATUS and relevant sections |
| 5 | Bash | 224 | 20,262 | M | Two whole roadmaps plus config; 20.3k, the largest response |
| 6 | Bash | 456 | 2,861 | N | Targeted native and redirect search |
| 7 | Bash | 232 | 2,887 | N | Narrow Swift and target checks |
| 8 | web_search | 84 | 3,629 | N | SSH library research |
| 9 | web_search | 58 | 3,330 | N | Vulnerability check |
| 10 | web_fetch | 49 | 111 | N | Fetch refused by rate limit (external) |
| 11 | web_search | 76 | 3,660 | N | Fork fix check |
| 12 | Bash | 337 | 7,652 | M | agent-init run late; read agent-patch source, which AGENTS.md reserves for repairs |
| 13 | web_search | 54 | 3,710 | N | libssh2 security record, after user rejected Citadel |
| 14 | web_search | 58 | 3,051 | N | russh security record |
| 15 | Bash | 837 | 3,222 | M | Edit assumed old text; it failed, but the version bump still ran |
| 16 | Bash | 314 | 1,495 | M | Recovery: attempted downgrade refused |
| 17 | Bash | 1,540 | 1,332 | M | Restored version files, updated docs, packaged 0.73.2 |
| 18 | Bash | 462 | 209 | N | External apply check; offline npm ci failed |
| 19 | present_files | 79 | 409 | N | Deliver 0.73.2 |
| 20 | Bash | 389 | 11,180 | N | Commit, read build workflow, npm ci |
| 21 | Bash | 200 | 2,776 | N | Toolchain check, agent-check PASS |
| 22 | Bash | 913 | 16,717 | M | API check was needed; cargo download list and source dumps gave 16.7k |
| 23 | Bash | 6,916 | 104 | N | Rust core, compiled |
| 24 | Bash | 1,387 | 1,380 | N | Test against a real sshd |
| 25 | Bash | 499 | 4,034 | N | Read existing native patterns |
| 26 | Bash | 566 | 12,871 | M | Seven reads in one call, 12.9k; no agent-context |
| 27 | Bash | 337 | 10,853 | M | Large ranges, 10.9k |
| 28 | Bash | 11,369 | 1,666 | M | Implementation; version and check piped to tail |
| 29 | Bash | 404 | 2,054 | N | Fix secure prompt, read failing test |
| 30 | Bash | 184 | 5,611 | M | Test list plus agent-patch source read |
| 31 | Bash | 1,087 | 2,464 | M | Stray SDK zip stopped packaging; rest of chain ran anyway |
| 32 | Bash | 792 | 1,601 | N | Remove zip, package, verify two bases |
| 33 | present_files | 79 | 409 | N | Deliver 0.74.0 |
| 34 | Bash | 565 | 14,277 | M | SDK audit answering the user; full changelogs, 14.3k |
| 35 | Bash | 533 | 11,201 | M | Generator, docs and permissions dumped, 11.2k |
| 36 | Bash | 4,815 | 525 | M | Docs fix, verify three bases; hand-built chain, gate piped |
| 37 | Bash | 185 | 950 | N | Leftover permission wording check |
| 38 | present_files | 132 | 603 | N | Deliver 0.74.1 and skill |
| 39 | Bash | 980 | 6,082 | M | Commit, icon check, cargo add; dependency noise |
| 40 | Bash | 5,404 | 634 | N | SFTP core, compiled |
| 41 | Bash | 1,988 | 942 | N | SFTP against a real sshd |
| 42 | Bash | 11,529 | 147 | M | SFTP API, icon, docs; check piped to grep |
| 43 | Bash | 424 | 412 | N | Text and base64 check |
| 44 | view | 84 | 306 | N | Look at icon |
| 45 | Bash | 748 | 966 | N | Package and verify 0.75.0 |
| 46 | present_files | 132 | 603 | N | Deliver 0.75.0 and skill |

## 5. Largest sources of avoidable overhead

| Source | What happened and why it cost | Cause |
| --- | --- | --- |
| Startup reading | #2–7 returned 47,739 chars (23% of all responses), much of it whole documents | Behavior; rules not enforced by tooling |
| Skill read | #1 returned 15,941 chars (8%) with no effect on the work | Skill triggering |
| Large dumps | #22, #26, #27, #34, #35 returned 66,000 chars. Much was needed, but in narrower form | Behavior; agent-context unused |
| Hand-built release check | Commit, package, clone, apply, test and copy retyped for each release | Tooling gap |
| Failed chains | `;` and pipes let later steps run after a failure (#15, #31) | Behavior |
| Library choice | Citadel was proposed before alternatives were compared, then three user messages followed. Part of this was user preference | Behavior |

## 6. Effective behaviors to keep

- Asked before adding a native dependency and a new IPA.
- Installed Rust and a local SSH server and tested wrong password, changed host key and size limits before delivery.
- Delivered the host-key memory it had proposed.
- Checked cumulative patches against each earlier base.
- Said plainly what had not been tested, including every iOS build.
- Gave a ready-to-paste build-workflow brief for the other AI.

## 7. Recommendations for T-03

| Priority | Change | Cause | Measure |
| ---: | --- | --- | --- |
| 1 | Add `agent-release.py`: package with all bases, apply in a clean clone, test, typecheck, copy to outputs; stop at the first failure | Tooling gap | No hand-built release chain |
| 2 | Make agent-check print only failing test names and diffs, and agent-version print one line, so there is no reason to pipe them | Tooling | 0 piped gates |
| 3 | AGENTS.md: send apt, cargo and npm output to a log; print errors and the last lines only | Instructions | No install response over 2,000 chars |
| 4 | CLAUDE.md first line: run agent-init, then read only what it names. No `cat` of whole roadmaps; use `agent-context --outline` | Instructions | Chars returned before first edit |
| 5 | AGENTS.md: after an interrupted reply, run `git status` and `git diff` before editing | Behavior | No edits against stale text |
| 6 | Add a test that every `host.*` capability appears in the SDK skill and no retired permission is described as current | Repository | Stale docs fail the check |
| 7 | Write the SDK skill zip into `.agent/artifacts`, not the repo root | Tooling | No packaging refusal |
| 8 | AGENTS.md: record a checkpoint with each delivery, or drop the tool | Instructions | One entry per patch |
| 9 | AGENTS.md: a repo zip needs no file-reading skill | Skill triggering | No skill read for unzip |

Smaller item: #37 showed `net:example.com` still used as an example in `src/reference.ts` and `sdk/host.d.ts`, and the reply then called the SDK docs updated.

## 8. Evidence limitations

- **At least one tool call is missing.** #12 shows a clean tree; #15–16 show AGENTS.md already edited and the version already 0.73.2. That edit likely came from an interrupted reply. It is not in the counts, and it may explain the #15 failure.
- Model, elapsed time, token use and quota are unknown. Thinking is exported only as short summaries.
- The uploaded repo is the 0.73.1 starting point, so delivered patches were not re-run for this grade. Test and device results come from the transcript.
- One session per condition. Claude graded a Claude session, so spot-check the audit.
