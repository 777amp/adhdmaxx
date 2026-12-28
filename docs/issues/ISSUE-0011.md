---
category: bug
severity: medium
status: open
verification: pending
occurrences: 1
title: sql.migrate reran a step and failed with table already exists on device.
id: ISSUE-0011
created: 2026-12-28
updated: 2026-12-28
---
# Problem

0.60.2, iOS 27.2.1: "table t already exists" from the SQLite check.

## Root cause

Unknown. PRAGMA user_version appears to have read below the step count.

## Reproduction

Run "SQLite and key-value" twice.

## Solution

0.60.3 adds step and database version to the error. Awaiting a rerun.

## Prevention

Device rerun of the check.
