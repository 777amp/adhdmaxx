# Batch 024: src/workspaces.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-040bcc7f874e — P3 — exportWorkspace emits layout, accent, byName, icon, shape, and hideNames but omits background, and importWorkspace creates the new workspace without b

Status: pending; origin: code-review (model)
File: src/workspaces.ts · line: 86-89
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
exportWorkspace emits layout, accent, byName, icon, shape, and hideNames but omits background, and importWorkspace creates the new workspace without background. An accent background, which is a small string unlike photo data, is lost on export/import roundtrip.

**Suggested fix:**
Export non-data background analogously to icon, validate it against ACCENTS on import, and set background on the imported workspace.

