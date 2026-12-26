# Batch 023: src/workspaces.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-fb1f5cdad0f8 — P2 — Stored includes the legacy grid boolean, but synthesized Home always uses layout grid. A legacy library with grid:false therefore gets a grid Home ins

Status: pending; origin: code-review (model)
File: src/workspaces.ts · line: 10-18
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Stored includes the legacy grid boolean, but synthesized Home always uses layout grid. A legacy library with grid:false therefore gets a grid Home instead of a list Home until Home is explicitly edited.

**Suggested fix:**
Derive the synthesized layout from the legacy setting: layout: lib.grid === false ? 'list' : 'grid'.

## G-a7196d57a0a7 — P2 — repair spreads the stored workspace and only overrides apps, order, wide, layout, and accent. Legacy or corrupt non-string icon/background values ther

Status: pending; origin: code-review (model)
File: src/workspaces.ts · line: 68-79
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
repair spreads the stored workspace and only overrides apps, order, wide, layout, and accent. Legacy or corrupt non-string icon/background values therefore survive. Later optional-chain calls such as w.icon?.startsWith and w.background?.startsWith throw TypeError for numbers, booleans, arrays, and objects, repeatedly crashing export or workspace settings.

**Suggested fix:**
Explicitly validate remaining fields in repair: keep icon/background only when typeof string, shape only when circle, and byName/hideNames only when boolean; otherwise replace them with undefined or false.

## G-66b5c918d489 — P3 — saveWorkspace persists all from workspaces(lib), which includes a synthesized Home when no explicit Home is stored. Saving any non-Home workspace ther

Status: pending; origin: code-review (model)
File: src/workspaces.ts · line: 25-30
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
saveWorkspace persists all from workspaces(lib), which includes a synthesized Home when no explicit Home is stored. Saving any non-Home workspace therefore materializes Home and freezes that snapshot, so Home stops following later legacy grid/byName changes even though Home itself was not edited.

**Suggested fix:**
Persist from the raw stored list lib.workspaces ?? [] plus an explicit Home only when present or when saving Home; apply the same raw-list approach in removeWorkspace.

## G-12eb48474e1c — P3 — If stored data has 12 non-Home workspaces and no explicit Home, slice(0, LIMIT) keeps all 12 and workspaces() then prepends synthesized Home, producin

Status: pending; origin: code-review (model)
File: src/workspaces.ts · line: 72-79
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
If stored data has 12 non-Home workspaces and no explicit Home, slice(0, LIMIT) keeps all 12 and workspaces() then prepends synthesized Home, producing 13 workspaces and violating LIMIT.

**Suggested fix:**
Slice the canonical list including synthesized Home, or slice saved non-Home entries to LIMIT - 1 when no explicit Home is present.

