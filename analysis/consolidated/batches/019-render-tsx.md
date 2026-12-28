# Batch 019: src/render.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-f9391dd3f710f945d2cd — P2 — DateTimePicker is given `onValueChange`, but @react-native-community/datetimepicker uses `onChange`; the current prop is not part of the native compon

Status: rejected; origin: guru (model)
File: src/render.tsx · line: 248-251
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
DateTimePicker is given `onValueChange`, but @react-native-community/datetimepicker uses `onChange`; the current prop is not part of the native component API, so date changes are never reported (or typechecking fails). The callback also dereferences `date` without handling the optional undefined date that dismiss/cancel events can provide.

**Suggested fix:**
Use `onChange={(event, date) => { if (!date) return; setValue(date.getTime()); press(node.onChange, date.getTime()); }}` and guard against an undefined date.

## F-7a4a508b32a535109bc9 — P2 — `dismiss` computes the new hidden count using `dismissCount`, but notifies the guest with only one `press(root.onBack)`. The navigation schema exposes

Status: rejected; origin: guru (model)
File: src/render.tsx · line: 269-274
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
`dismiss` computes the new hidden count using `dismissCount`, but notifies the guest with only one `press(root.onBack)`. The navigation schema exposes `onBack` without a count and says to remove the last screen, so when `onDismissed` reports `dismissCount > 1` the guest removes one screen while the native stack hides several; the next render resets `pop.count` because `total` changed, causing dismissed screens to reappear or leaving the guest/native stacks inconsistent.

**Suggested fix:**
Notify the guest once per dismissed screen (or extend `onBack` to accept `dismissCount`) so the guest removes the same number of screens that the native stack dismissed, and avoid resetting the hidden count until the guest stack has synchronized.

## F-5fd8a53fc718313040f6 — P3 — Stepper arithmetic is hard-rounded to six decimal places. Any `step` smaller than 1e-6, or a current value with more than six fractional digits, compu

Status: pending; origin: guru (model)
File: src/render.tsx · line: 187
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Stepper arithmetic is hard-rounded to six decimal places. Any `step` smaller than 1e-6, or a current value with more than six fractional digits, computes `next === value` and permanently disables both controls; existing values are also rounded on each step despite the schema placing no precision limit on `step` or `value`.

**Suggested fix:**
Round only to the precision required by `step`/`value` (or avoid the fixed 1e6 rounding and use an epsilon comparison) instead of truncating all values to six decimal places.

