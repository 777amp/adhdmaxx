---
category: dx
severity: untriaged
status: resolved
verification: verified
occurrences: 1
title: No `node_modules` in the upload
legacy_context: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
id: ISSUE-0002
created: 2026-12-28
updated: 2026-12-28
evidence: node_modules are installed; npm test passes (156/156). The source-only
  upload condition no longer applies to the current working tree.
---
# Problem

No `node_modules` in the upload

## Root cause

Source-only ZIP

## Solution

`npm ci --ignore-scripts`

## Prevention

Install before the baseline run

## Verification

Imported historical report; independent verification pending.

## History

- Imported from docs/ISSUES.md: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
- 2026-12-28: Resolved: node_modules are installed; npm test passes (156/156). The source-only upload condition no longer applies to the current working tree.
