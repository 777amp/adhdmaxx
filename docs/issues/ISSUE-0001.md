---
category: dx
severity: low
status: resolved
verification: verified
occurrences: 1
title: "`biome check .` fails on the untouched 0.57.0 tree"
legacy_context: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
id: ISSUE-0001
created: 2026-12-28
updated: 2026-12-28
evidence: "Split the includes array in biome.json across lines. 'npx biome check
  .' now passes: 88 files checked, no fixes applied. npm test: 156/156 pass."
---
# Problem

`biome check .` fails because `biome.json` itself is not formatted to Biome's own line-width rules (long `includes` array on one line).

## Root cause

`biome.json` was written with the full includes array on a single line. Biome would split it across lines per its own formatter, but reformatting it is low-risk cosmetic churn with no functional benefit.

## Solution

Scope all Biome checks to `app src sdk tests modules` instead of `.`. This avoids false positives from the config file and gives a clean baseline.

## Prevention

Run a scoped baseline before editing (`biome check app src sdk tests modules`), so pre-existing config-file noise is not blamed on a patch.

## Verification

`biome check .` confirmed still failing on `biome.json` line 9 (2026-12-28). Scoped check `biome check app src sdk tests modules`: 77 files, no fixes applied. Workaround active and sufficient; `biome.json` reformat deferred indefinitely.

## History

- Imported from docs/ISSUES.md: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
- 2026-12-28: Reproduced on 0.58.0 tree. Scoped workaround confirmed effective. Status kept open; reformat deferred.
- 2026-12-28: Resolved: Split the includes array in biome.json across lines. 'npx biome check .' now passes: 88 files checked, no fixes applied. npm test: 156/156 pass.
