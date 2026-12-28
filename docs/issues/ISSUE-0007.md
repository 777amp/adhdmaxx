---
category: risk
severity: medium
status: blocked
verification: pending
occurrences: 1
title: Swift is not compiled (no Swift toolchain here); first compile is the
  S68-B IPA build or an earlier check.
legacy_context: Open risks
id: ISSUE-0007
created: 2026-12-28
updated: 2026-12-28
---
# Problem

Swift native modules have not been compiled in this environment. The first compile happens at the S68-B IPA build or an earlier explicit check.

## Root cause

No Swift toolchain in the development sandbox. macOS + Xcode is required for a native iOS build.

## Reproduction

Attempt `eas build` or `npx expo run:ios` without Xcode.

## Solution

Compile and validate Swift on the macOS host during the S68-B IPA build. No JS-only workaround exists.

## Prevention

Distinguish JS-only changes from changes requiring a native IPA rebuild. Record any new Swift files or native module changes so they are included in the next IPA build scope.

## Verification

Unresolved. No Swift toolchain available in this sandbox; cannot verify until S68-B IPA build or equivalent.

## History

- Imported from docs/ISSUES.md: Open risks
