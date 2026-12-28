---
category: dx
severity: medium
status: resolved
verification: verified
occurrences: 1
title: Extracted patch sources contaminate TypeScript validation
affected_versions:
  - 0.58.0
related:
  - ISSUE-0009
id: ISSUE-0010
created: 2026-12-28
updated: 2026-12-28
evidence: "tsc --noEmit: no errors. No adhdmaxx-*.zip staging tree present in
  repository. Typecheck scans only the applied project sources."
---
# Problem

Typecheck emitted 137 errors, all in extracted adhdmaxx-0.58.0-patch/files sources (four files).

## Root cause

Temporary patch tree was still under the repository when TypeScript scanned sources; incomplete duplicated modules caused errors.

## Reproduction

Apply a wrapper-directory patch and typecheck before removing its staging tree.

## Solution

Extract outside the repository, or remove temporary extraction files immediately after applying. Retain ZIP until validation passes.

## Prevention

Verify patch structure and run checks against only the applied project tree.

## Verification

Observed diagnostic paths prove staging contamination; clean typecheck of the current repository passed during DX work, but original patch procedure has not been replayed.

## History

- 2026-12-28: User reported 137 errors in patch staging files.
- 2026-12-28: Resolved: tsc --noEmit: no errors. No adhdmaxx-*.zip staging tree present in repository. Typecheck scans only the applied project sources.
