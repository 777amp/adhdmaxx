# Batch 017: References/Workspace/workspaceeditdark.html

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-447aa14ddf25f8566c44 — P2 — The Done button has no id/class hook and no click handler in the page script. Clicking it does nothing, so the user cannot dismiss the edit sheet or a

Status: pending; origin: guru (model)
File: References/Workspace/workspaceeditdark.html · line: 171-173
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The Done button has no id/class hook and no click handler in the page script. Clicking it does nothing, so the user cannot dismiss the edit sheet or apply workspace changes.

**Suggested fix:**
Give the Done button an identifier or class and attach a click handler that persists the workspace edits and closes/dismisses the editing sheet.

## F-d51ec234c8286b63785d — P2 — The Remove button does not remove the item from the active workspace or move it to Suggested; it only toggles the row opacity between `0.4` and `1`. W

Status: pending; origin: guru (model)
File: References/Workspace/workspaceeditdark.html · line: 347-351
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The Remove button does not remove the item from the active workspace or move it to Suggested; it only toggles the row opacity between `0.4` and `1`. Workspace membership therefore cannot be changed through this control.

**Suggested fix:**
Remove the row from the active list (and update workspace state/counts) on remove, optionally moving the entry into the Suggested list; do not represent removal solely with opacity.

## F-f2a83f26b4007042981c — P2 — The Add button adds `bg-claude-orange` and `text-dark-on-primary` while retaining the existing `bg-dark-surface-container-high` and `text-dark-on-surf

Status: pending; origin: guru (model)
File: References/Workspace/workspaceeditdark.html · line: 354-358
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The Add button adds `bg-claude-orange` and `text-dark-on-primary` while retaining the existing `bg-dark-surface-container-high` and `text-dark-on-surface` classes. These are conflicting Tailwind utilities, so the computed color depends on generated stylesheet order and the active-state toggle may not visibly change the button.

**Suggested fix:**
Use mutually exclusive state classes (remove the old background/text classes when enabling the active state, or drive styling from `aria-pressed`/`data-state`), so only one background and text color utility applies at a time.

