# Batch 029: src/workspaces.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-d4d9e196c8a798b7aad6 — P2 — exportWorkspace keeps any non-data icon, including emoji or typed text that IconPicker accepts, but importWorkspace restores an icon only when it is o

Status: pending; origin: guru (model)
File: src/workspaces.ts · line: 157,202
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
exportWorkspace keeps any non-data icon, including emoji or typed text that IconPicker accepts, but importWorkspace restores an icon only when it is one of SYMBOLS. Exporting and re-importing a workspace with an emoji/custom icon silently drops that icon.

**Suggested fix:**
Accept the same bounded icon forms on import as the picker/export use, or exclude non-SYMBOLS icons in export as well so both directions agree.

## F-61846a6c33162db0a57b — P2 — workspaces() synthesizes Home with a hard-coded 'grid' layout and reads only lib.byName; it never uses lib.grid even though Stored.grid exists and the

Status: pending; origin: guru (model)
File: src/workspaces.ts · line: 56-60
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
workspaces() synthesizes Home with a hard-coded 'grid' layout and reads only lib.byName; it never uses lib.grid even though Stored.grid exists and the comment says Home should follow the older grid setting. A stored library with grid: false therefore shows Home as a grid instead of a list until the user edits Home.

**Suggested fix:**
Derive the synthesized Home layout from lib.grid (for example, lib.grid === false ? 'list' : 'grid') while keeping the lib.byName fallback.

## F-165896bbd2c1f180d7d8 — P2 — members() treats a missing apps field as 'all apps' (w.apps ? ... : apps), but repair() rewrites a missing or non-array apps field on a non-Home works

Status: pending; origin: guru (model)
File: src/workspaces.ts · line: 84,126
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
members() treats a missing apps field as 'all apps' (w.apps ? ... : apps), but repair() rewrites a missing or non-array apps field on a non-Home workspace to []. A type-valid or legacy non-Home workspace without apps therefore loses all of its apps after repair.

**Suggested fix:**
Make repair() and members() agree: preserve undefined for missing apps if it means all apps, or populate it with all current app ids; only convert explicit invalid arrays to an empty list.

## F-b77725dc36e4d6a81f2e — P3 — appTint computes a stable accent for apps without a chosen tint, but AppIcon passes neutral={!app.tint}. Squircle ignores tint when neutral is true, s

Status: pending; origin: guru (model)
File: src/launcher.tsx · line: 13,43
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
appTint computes a stable accent for apps without a chosen tint, but AppIcon passes neutral={!app.tint}. Squircle ignores tint when neutral is true, so uncolored apps render neutral and the computed fallback color is never displayed.

**Suggested fix:**
Pass neutral={false} when the appTint fallback should be used, or remove the appTint fallback/comment if neutral is the intended default.

