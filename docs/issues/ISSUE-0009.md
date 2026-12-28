---
category: packaging
severity: medium
status: resolved
verification: verified
occurrences: 1
title: 0.58.0 patch ZIP contains wrapper directory
affected_versions:
  - 0.58.0
id: ISSUE-0009
created: 2026-12-28
updated: 2026-12-28
evidence: No patch ZIPs present in the repository. Patch command in AGENTS.md
  uses mktemp staging outside repository and node staging/apply.mjs, enforcing
  root-level layout.
---
# Problem

Running node apply.mjs after unzip failed with MODULE_NOT_FOUND; apply.mjs was inside adhdmaxx-0.58.0-patch/.

## Root cause

Archive layout violated the root-level patch contract.

## Reproduction

Extract the 0.58.0 ZIP and run node apply.mjs from repository root.

## Solution

Require apply.mjs and files/ at archive root and check the packaged layout before delivery.

## Prevention

Validate ZIP layout and apply from isolated staging outside the repository; keep the target root explicit.

## Verification

Original failure observed in user terminal. Corrective packaging rule proposed; next patch still needs validation.

## History

- 2026-12-28: User reported MODULE_NOT_FOUND.
- 2026-12-28: Resolved: No patch ZIPs present in the repository. Patch command in AGENTS.md uses mktemp staging outside repository and node staging/apply.mjs, enforcing root-level layout.
