# PRE-01 — Claude baseline

Date: 2026-12-30. Source: supplied full Markdown export, `ADHDMaxx 0.68.0 device test report-2026-12-30-full.md`. The raw export is not committed. Command numbers below are chronological shell-request items in that export.

## Outcome and evidence coverage

| Metric | Observed |
| --- | ---: |
| Transcript bytes | 230,238 |
| Activity groups | 9 |
| Shell requests | 23 |
| Recorded command responses | 21/23 |
| Thinking items | 19 |
| Attachments | 3 |
| Visible request characters | 78,769 |
| Visible response characters | 130,254 |
| Delivered patch versions | 3 |
| Unfinished version | 0.71.0 |

The export records no explicit truncation markers, but command responses 5 and 17 are missing. Some non-shell activities (including web research and skill activity) are visible despite incomplete counters. Counts are therefore not total model calls or provider usage. Model, elapsed time, quota consumption and billed tokens are not established by these measurements.

| Version/phase | Evidence | Status |
| --- | --- | --- |
| 0.68.0 baseline | #7: 184 tests passed, no failures | Baseline automated checks; earlier user device report belongs to the starting version |
| 0.69.0 | #10: 185 pass/1 fail; #11: 186 pass/0 fail, no typecheck errors shown; #12: external apply validation and 28 changed files | Patch delivered |
| 0.70.0 | #14: syntax error, 17 pass/1 suite fail; #16: 188 pass/0 fail, no typecheck errors shown; #17 response missing | Patch delivered; external-stage/cumulative verification requested but its response is not independently visible |
| 0.70.1 | #19: 189 pass/0 fail twice, including external application | Fix patch delivered; Swift compilation and physical-device confirmation pending |
| 0.71.0 | #23: 190 pass/1 fail; no typecheck errors shown | Native work unfinished; no final patch evidenced; no native compilation |

User's subsequent 0.70.0 report confirmed file sharing and background upload behavior, but opening a text file exposed a file URL instead of text. Download resume and scheduled background behavior were unverified. An ESLint failure in `app/data/[id].tsx` was reported as pre-existing; #17's missing output prevents independent confirmation of its baseline comparison.

## Command-level audit

Response counts are visible response-body characters; dash = missing, not zero. Classes: **N** necessary, **M** mixed work and overhead, **A** avoidable component, **U** incomplete evidence. Classification applies to the described operations, not every character in a command.

| # | Chars | Class | Evidence and assessment |
| ---: | ---: | --- | --- |
| 1 | 3,437 | M | Unzip, inventory, Markdown sizes, efficient-dev skill read. Extraction and orientation useful; broad inventory/extra skill context candidates for T01. |
| 2 | 11,143 | M | `cat AGENTS.md CLAUDE.md PLAN.md docs/ROADMAP.md`: rules/current plan necessary; full roadmap and overlapping instruction context can be minimized. |
| 3 | 15,188 | M | Roadmap-7, status, changelog, testing guide, package, git status/log. Current constraints necessary; bulk historical/release text likely overbroad. |
| 4 | 11,313 | M | Roadmap-8, background/build policy, tree/listings, diagnostics and SDK search. Native requirements relevant; narrower sections/symbol searches preferable. |
| 5 | — | U | Transfer/native/Swift/SDK discovery requested; missing response means no output or result claim. |
| 6 | 12,005 | M | Device/host-call/capability/SDK/test files. Relevant contracts and tests necessary; return focused ranges rather than broad source/doc text. |
| 7 | 6,517 | N | Snapshot, `npm ci` without scripts, baseline tests/typecheck, SDK archive comparison. Legitimate setup and baseline; reuse dependencies if compatible, not guaranteed. |
| 8 | 12,330 | M | Host-call/core, archive/skills/source inspection. Relevant implementation discovery, with scope/output pressure. |
| 9 | 11,218 | M | Links/install and archive inspection. Relevant but review whether narrow ranges could replace repeated surrounding context. |
| 10 | 956 | M | Generated p1.py (10,299 request chars), implementation/docs/version edits; permission reachability test failed. Actual implementation necessary; version boilerplate and contract drift reducible. |
| 11 | 579 | M | Corrected reachability test; wrote pack.py/verify.sh and synchronized release metadata. Recovery and guard necessary; repeatedly authoring packaging functions avoidable. |
| 12 | 142 | N | Apply verification and snapshot p1. Required delivery protection; reusable packaging/verification can reduce setup. |
| 13 | 8,455 | N/M | App layout and transfer-test source. Relevant to second batch; constrain to changed contracts if possible. |
| 14 | 1,490 | M | p2.py (17,843 request chars); TS1005 at src/testing.ts:61:3, suite failure. Necessary feature work; mechanical syntax regression avoidable. |
| 15 | 1,665 | N | Targeted inspection of failing lines. Efficient failure diagnosis. |
| 16 | 585 | N | Syntax correction and validation, 188 passing tests. Required rerun after a change. |
| 17 | — | U | Requested cumulative ZIP/application from original baseline and p1, and baseline lint comparison. Response missing; no verified result claim. |
| 18 | 7,070 | N | Targeted native share extension investigation after user device feedback. Justified new defect work. |
| 19 | 1,046 | N/M | Snapshot and p3.py → security-scoped file URL text handling (up to 2,000 chars), pack and external verification. Genuine fix; reusable tooling could reduce mechanical work. |
| 20 | 11,843 | M | Networking/remote MCP source and research; user then redirected to native work. Abandoned branch of investigation is overhead in hindsight; scope change is not automatically agent fault. |
| 21 | 4,038 | N | Native discovery and permissions contracts. Required for redirected work. |
| 22 | 8,600 | N/M | Further native contracts and snapshot. Relevant prerequisites; target exact symbols and reuse snapshot automation. |
| 23 | 634 | M | Native N-D02/N-D06 edits (33,760 request chars); copy permission fixture failed because new bluetooth/discovery false values were absent from expectations. No delivered patch before usage ended. |

## Where the volume was concentrated

| Segment | Visible response chars | Share of recorded response chars |
| --- | ---: | ---: |
| Commands 1–4 | 41,081 | 31.5% |
| Commands 1–9 (including 1–4; #5 missing) | 83,151 | 63.8% |
| Commands 10–23 (#17 missing) | 47,103 | 36.2% |

The three large implementation requests (#10, #14, #23) account for 61,902 characters, approximately 78.6% of visible request characters. They include substantive application work; only the mechanical version, packaging and repeated bookkeeping parts are clear automation candidates. Neither segment demonstrates a measured token saving.

## Grade: 65/100 (C)

| Dimension | Score | Rationale |
| --- | ---: | --- |
| Validated progress | 23/30 | Three delivered versions; 0.71.0 unfinished with failing test, native/device checks still pending. |
| Context efficiency | 10/20 | #1–9 dominated output; broad startup reads and repeated surrounding source/doc context. Native contract reads themselves were often needed. |
| Execution efficiency | 9/15 | Good baseline and targeted failure follow-up; handmade deterministic version/packaging work and large edit batches. |
| Error prevention/recovery | 8/15 | Permission test failure, TS syntax error, and final permission-fixture drift. Two failures recovered; final one not recovered. |
| Delivery efficiency | 8/10 | Reused pack/verify once authored and external apply checks shown; #17 missing and ad-hoc packaging authored in-session. |
| Scope/instruction adherence | 7/10 | Real progress and user feedback acted on; broader startup reading than necessary, plus a redirected research branch. No evidence of deliberate bypass of native gates. |

This is an evidence-based judgment under [the rubric](../GRADING.md), not an exact token-efficiency score. The largest opportunity is smaller context returns before edits, followed by deterministic packaging/version operations and preventing mechanically inconsistent contract updates. Do not omit necessary tests to chase fewer calls.

See [optimization register](../OPTIMIZATIONS.md) and [pending T-01](../TESTS/T-01.md).
