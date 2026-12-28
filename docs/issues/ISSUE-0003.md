---
category: dx
severity: untriaged
status: resolved
verification: verified
occurrences: 1
title: Folders test failed (1 of 153)
legacy_context: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
id: ISSUE-0003
created: 2026-12-28
updated: 2026-12-28
evidence: tests/core.test.ts asserts 'folders':2 and all 156 tests pass (npm
  test, 2026-12-28 baseline). The capability version assertion matches the
  implemented value.
---
# Problem

Folders test failed (1 of 153)

## Root cause

It asserted capability version `"folders":1`; S65a raised it to 2

## Solution

Updated the assertion

## Prevention

Search tests for the version when bumping a capability

## Verification

Imported historical report; independent verification pending.

## History

- Imported from docs/ISSUES.md: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
- 2026-12-28: Resolved: tests/core.test.ts asserts 'folders':2 and all 156 tests pass (npm test, 2026-12-28 baseline). The capability version assertion matches the implemented value.
