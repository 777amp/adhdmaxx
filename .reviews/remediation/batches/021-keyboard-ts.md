# Batch 021: src/keyboard.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-1d5e0ccbdc14 — P2 — keyboardWillChangeFrame is iOS-only in React Native. On Android it never fires, so inset remains at its initial value of 0 and content at the bottom o

Status: pending; origin: code-review (model)
File: src/keyboard.ts · line: 10-13
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
keyboardWillChangeFrame is iOS-only in React Native. On Android it never fires, so inset remains at its initial value of 0 and content at the bottom of the view can remain hidden behind the keyboard.

**Suggested fix:**
On Android, listen to keyboardDidShow to compute the overlap and keyboardDidHide to reset the inset to 0; retain keyboardWillChangeFrame on iOS, and remove all subscriptions during cleanup.

