# Batch 014: References/Workspace/classicappgriddark.html

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-5e7b4764c42d0c745ea2 — P3 — The viewport meta disables user scaling with maximum-scale=1.0 and user-scalable=no, preventing users from pinch-zooming the 11.5px app labels and oth

Status: pending; origin: guru (model)
File: References/Workspace/classicappgriddark.html · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The viewport meta disables user scaling with maximum-scale=1.0 and user-scalable=no, preventing users from pinch-zooming the 11.5px app labels and other small text on mobile. This fails the standard text-resize accessibility requirement.

**Suggested fix:**
Drop maximum-scale and user-scalable=no and keep only width=device-width, initial-scale=1.0, relying on the touch-action/select-none styling for gesture control.

## F-d6a7059b62562f7ba9ec — P3 — The viewport meta sets maximum-scale=1.0 together with user-scalable=no, which prevents users from pinch-zooming. On mobile this breaks the standard a

Status: pending; origin: guru (model)
File: References/Workspace/compactappgriddark.html · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The viewport meta sets maximum-scale=1.0 together with user-scalable=no, which prevents users from pinch-zooming. On mobile this breaks the standard accessibility requirement (WCAG 1.4.4) and makes the 10-11px grid labels unreadable for low-vision users.

**Suggested fix:**
Use "width=device-width, initial-scale=1.0" and drop maximum-scale/user-scalable so browser zoom remains available.

## F-dc459cb5881c4cf28b73 — P3 — The viewport setting disables pinch zoom (maximum-scale=1.0, user-scalable=no), preventing low-vision users from enlarging the interface.

Status: pending; origin: guru (model)
File: References/Workspace/compactapplistdark.html · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The viewport setting disables pinch zoom (maximum-scale=1.0, user-scalable=no), preventing low-vision users from enlarging the interface.

**Suggested fix:**
Remove maximum-scale and user-scalable=no, or set user-scalable=yes, and keep the layout responsive.

## F-2da4f5ffa3ecbb292344 — P3 — The viewport meta disables pinch-zoom (maximum-scale=1.0 and user-scalable=no). On iOS/Android this removes the only way for low-vision users to enlar

Status: pending; origin: guru (model)
File: References/Workspace/groupedapplistdark.html · line: 3
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The viewport meta disables pinch-zoom (maximum-scale=1.0 and user-scalable=no). On iOS/Android this removes the only way for low-vision users to enlarge the search field, app names and descriptions, which are rendered at 12-14px.

**Suggested fix:**
Use <meta name="viewport" content="width=device-width, initial-scale=1.0"> and drop maximum-scale/user-scalable; keep the layout usable at zoomed sizes instead of blocking zoom.

