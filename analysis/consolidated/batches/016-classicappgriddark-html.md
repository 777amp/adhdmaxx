# Batch 016: References/Workspace/classicappgriddark.html

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-da952da41d4e6f389442 — P3 — The theme overrides Tailwind's `borderRadius` scale so `DEFAULT` is 12px (instead of 4px). The folder thumbnails use bare `rounded` on the 2x2 mini-ic

Status: pending; origin: guru (model)
File: References/Workspace/classicappgriddark.html · line: 63-71
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The theme overrides Tailwind's `borderRadius` scale so `DEFAULT` is 12px (instead of 4px). The folder thumbnails use bare `rounded` on the 2x2 mini-icon cells (about 19x19px inside a w-14/h-14 folder with p-1.5 and gap-1), so the 12px radius is clamped to half the box size and those cells render as circles rather than subtly rounded squares.

**Suggested fix:**
Do not redefine `DEFAULT` in the borderRadius scale for this purpose; introduce a named token (e.g. 'tile': '12px') for the large surfaces and set the folder mini-cells to a small explicit radius such as `rounded-[6px]` or `rounded-sm` so they stay square-ish.

## F-fa4edb5eafe9e32a0390 — P3 — The search handler only toggles each row's display style, so group containers and dividers are not updated. When a query matches nothing in a group, t

Status: pending; origin: guru (model)
File: References/Workspace/groupedapplistdark.html · line: 365-372
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The search handler only toggles each row's display style, so group containers and dividers are not updated. When a query matches nothing in a group, the section heading still shows and its rounded, bordered container renders as an empty card (only its 1px borders remain). When the first row of a group is filtered out, the newly first visible row still gets Tailwind's divide-y top border (the selector is `:not([hidden]) ~ :not([hidden])`, and display:none does not match `[hidden]`), so the line doubles up against the card's own border.

**Suggested fix:**
After hiding rows, walk each `<section>`, hide it (e.g. `section.hidden = !section.querySelector('.list-row:not([hidden])')`) when no row matches, and hide filtered rows with the `hidden` attribute (or a CSS class) instead of inline display so divide-y's `:not([hidden])` selector skips them.

