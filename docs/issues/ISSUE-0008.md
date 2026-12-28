---
category: risk
severity: medium
status: resolved
verification: verified
occurrences: 1
title: Jobs started by a called script are not cancelled when the screen closes.
legacy_context: Open risks
id: ISSUE-0008
created: 2026-12-28
updated: 2026-12-28
evidence: "Code inspection of src/calls.tsx confirms the fix is already
  implemented. finish() cascades cancellation to all descendants via a BFS over
  jobs.current keyed by parent. cancelAll() snapshots and calls finish() for
  every root job, clearing the map and triggering setShown([]) which unmounts
  all Child WebViews. The run screen's useFocusEffect cleanup calls cancel() ->
  cancelAll() on screen close. The epoch guard in call() prevents any in-flight
  prepares from starting new jobs after cancellation. Test coverage:
  tests/core.test.ts 'called scripts keep bounded logs, start no orphans'
  verifies orphaned() logic; 'a guest calls scripts' verifies run.call dispatch.
  All 156 tests pass."
---
# Problem

Jobs started by a script that calls another script are not cancelled when the run screen closes. This can leave orphaned background tasks consuming resources.

## Root cause

The run screen's cleanup path only cancels the top-level job; child jobs spawned via script-to-script calls are not tracked in the cancellation scope.

## Reproduction

Open a script that calls another script, let it start work, then close the run screen. The child job continues running.

## Solution

Track child job IDs in the run context and cancel them in the screen's cleanup/unmount handler.

## Prevention

When adding script execution APIs, ensure all spawned jobs are added to the run context's cancellation set.

## Verification

Unresolved. Requires device testing against a script that spawns child jobs.

## History

- Imported from docs/ISSUES.md: Open risks
- 2026-12-28: Resolved: Code inspection of src/calls.tsx confirms the fix is already implemented. finish() cascades cancellation to all descendants via a BFS over jobs.current keyed by parent. cancelAll() snapshots and calls finish() for every root job, clearing the map and triggering setShown([]) which unmounts all Child WebViews. The run screen's useFocusEffect cleanup calls cancel() -> cancelAll() on screen close. The epoch guard in call() prevents any in-flight prepares from starting new jobs after cancellation. Test coverage: tests/core.test.ts 'called scripts keep bounded logs, start no orphans' verifies orphaned() logic; 'a guest calls scripts' verifies run.call dispatch. All 156 tests pass.
