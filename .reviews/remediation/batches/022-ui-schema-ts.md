# Batch 022: src/ui-schema.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-877522129940 — P2 — Despite the clean-copy contract, leaf props are only shallow-copied: menu items arrays/objects and picker options arrays are retained by reference fro

Status: pending; origin: code-review (model)
File: src/ui-schema.ts · line: 107-107
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Despite the clean-copy contract, leaf props are only shallow-copied: menu items arrays/objects and picker options arrays are retained by reference from the untrusted input, so mutating the original after parseUi changes the parsed tree's titles, actions, or options without revalidation.

**Suggested fix:**
When building the clean node, clone nested prop arrays and objects for menu and picker nodes (copy the options array and create new item objects containing only the validated fields) instead of retaining them by reference.

## G-57160daa3492 — P2 — Array.prototype.map skips holes in sparse arrays, so a sparse children array is copied without visiting or counting the missing entries; for example a

Status: pending; origin: code-review (model)
File: src/ui-schema.ts · line: 109-109
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Array.prototype.map skips holes in sparse arrays, so a sparse children array is copied without visiting or counting the missing entries; for example a navigation with Array(1) passes the 1-to-10 screens check while containing no screen. The same hole-skipping applies to the picker options and menu items validators.

**Suggested fix:**
Reject sparse arrays by checking every index is present (e.g. an index loop requiring Object.hasOwn(arr, i)) for children, picker options, and menu items before mapping or validating them.

