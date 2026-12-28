# Batch 022: sdk/manifest.schema.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-38bf348d62fee02dec90 — P2 — The id pattern accepts path-special values such as `.` and `..` because `.` is allowed anywhere. IDs are interpolated into route paths like `/run/${ta

Status: rejected; origin: guru (model)
File: sdk/manifest.schema.json · line: 11
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The id pattern accepts path-special values such as `.` and `..` because `.` is allowed anywhere. IDs are interpolated into route paths like `/run/${target.id}` and `/edit/${id}`, so such IDs normalize to current/parent routes; if IDs are also used as storage or package filenames, dot-segment traversal is possible.

**Suggested fix:**
Require an alphanumeric first character and reject `.`/`..` and trailing dots, for example by switching to a pattern like `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$` plus validation that disallows trailing dots.

## F-5339ca4046ca7f67eecd — P2 — The schema only requires `manifest` and `name`; neither `code` nor `entry` is required, both can appear together, and empty strings pass. A manifest w

Status: pending; origin: guru (model)
File: sdk/manifest.schema.json · line: 5-10
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The schema only requires `manifest` and `name`; neither `code` nor `entry` is required, both can appear together, and empty strings pass. A manifest with no package payload or with both package forms validates even though it cannot be loaded consistently.

**Suggested fix:**
Enforce exactly one package form using `oneOf` with `code` or `entry` required, and add `minLength: 1` to both string schemas.

