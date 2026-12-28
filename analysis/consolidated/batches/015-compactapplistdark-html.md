# Batch 015: References/Workspace/compactapplistdark.html

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-9efe16725a48e99367d5 — P2 — The body is forced to at least 884px instead of the viewport height. On devices shorter than 884px the bottom search/home-indicator block is pushed be

Status: pending; origin: guru (model)
File: References/Workspace/compactapplistdark.html · line: 133
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The body is forced to at least 884px instead of the viewport height. On devices shorter than 884px the bottom search/home-indicator block is pushed below the fold and the page scrolls; on taller devices the flex footer is no longer pinned to the bottom.

**Suggested fix:**
Replace min-h-[884px] with min-h-screen or min-h-[100dvh] and remove the stitch metadata; add safe-area padding if the bottom controls should remain pinned on notched devices.

## F-4b5dbad1b4c6985db67a — P3 — The body has a hardcoded minimum height of 884px combined with `flex flex-col justify-between`. On devices whose layout viewport is shorter (e.g. 375x

Status: pending; origin: guru (model)
File: References/Workspace/compactappgriddark.html · line: 134
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The body has a hardcoded minimum height of 884px combined with `flex flex-col justify-between`. On devices whose layout viewport is shorter (e.g. 375x667 iPhone SE), the page becomes taller than the screen and introduces ~217px of forced scrolling/empty space below the bottom bar, instead of fitting the viewport as the `justify-between` layout intends.

**Suggested fix:**
Replace `min-h-[884px]` with a viewport-relative height such as `min-h-screen` / `min-h-[100dvh]` so the layout adapts to every device height.

## F-89885abe976add1b8e31 — P3 — The body applies the `select-none` utility (user-select: none), which is inherited by the search input at the bottom of the page. On WebKit/iOS this p

Status: pending; origin: guru (model)
File: References/Workspace/compactappgriddark.html · line: 134
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The body applies the `select-none` utility (user-select: none), which is inherited by the search input at the bottom of the page. On WebKit/iOS this prevents placing the caret or selecting typed text in the search field, so the search box behaves incorrectly even though it is meant to be editable.

**Suggested fix:**
Remove `select-none` from body (or add `select-text` to the #searchInput element) so text selection and caret placement work inside inputs.

## F-760c340cf1c91122bb01 — P3 — The only text input on the page is labelled solely by its placeholder attribute. Screen readers have no durable accessible name for the control, and t

Status: pending; origin: guru (model)
File: References/Workspace/compactappgriddark.html · line: 327-334
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The only text input on the page is labelled solely by its placeholder attribute. Screen readers have no durable accessible name for the control, and the name disappears as soon as the user types, so assistive-technology users cannot identify the field.

**Suggested fix:**
Add an explicit name, e.g. `<label class="sr-only" for="searchInput">Search apps and scripts</label>` or `aria-label="Search apps and scripts"` on the input.

