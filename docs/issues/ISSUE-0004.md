---
category: dx
severity: untriaged
status: resolved
verification: verified
occurrences: 1
title: Biome format error in `src/core.ts`
legacy_context: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
id: ISSUE-0004
created: 2026-12-28
updated: 2026-12-28
evidence: "npx biome check app src sdk tests modules: 'Checked 77 files in 37ms.
  No fixes applied.' src/core.ts passes clean."
---
# Problem

Biome format error in `src/core.ts`

## Root cause

Long method list written on two lines

## Solution

`biome format --write`

## Prevention

Format edited files before checking

## Verification

Imported historical report; independent verification pending.

## History

- Imported from docs/ISSUES.md: 2026-12-28, Roadmap 7 Phase B, 0.58.0 (S65a, S65b)
- 2026-12-28: Resolved: npx biome check app src sdk tests modules: 'Checked 77 files in 37ms. No fixes applied.' src/core.ts passes clean.
