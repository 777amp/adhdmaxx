# Batch 028: app/workspace.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-2701dd45af579b88fdc9 — P2 — The background picker passes the literal `'photo'` asserted as `'none'`, which is an invalid TypeScript literal assertion (TS2352). At runtime `'photo

Status: rejected; origin: guru (model)
File: app/workspace.tsx · line: 82-86
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The background picker passes the literal `'photo'` asserted as `'none'`, which is an invalid TypeScript literal assertion (TS2352). At runtime `'photo'` is also not a key in the supplied `Chips` options (`none` plus `ACCENTS`), so a workspace with a photo background never matches a chip value and the value is typed incorrectly.

**Suggested fix:**
Add an explicit `photo` option/value and handle it in `onPick`, or pass a correctly typed value supported by `Chips` instead of asserting `'photo'` to the unrelated literal `'none'`.

## F-913eea48554273c0488b — P2 — Appearance.setColorScheme does not accept the string 'unspecified'; React Native expects 'light', 'dark', or null. When theme is undefined (follow sys

Status: rejected; origin: guru (model)
File: src/ui.tsx · line: 28
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Appearance.setColorScheme does not accept the string 'unspecified'; React Native expects 'light', 'dark', or null. When theme is undefined (follow system), the call will either fail type checking or leave the previous override in place instead of resetting to the system appearance.

**Suggested fix:**
Pass null to reset to the system scheme: Appearance.setColorScheme(theme ?? null).

