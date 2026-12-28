# Batch 039: src/keyboard.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-158c8b5cc0780c3eae66 — P2 — The hook only subscribes to keyboardWillChangeFrame, which is an iOS-only Keyboard event. Android never emits it, so the returned inset remains 0 and 

Status: pending; origin: guru (model)
File: src/keyboard.ts · line: 10
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
The hook only subscribes to keyboardWillChangeFrame, which is an iOS-only Keyboard event. Android never emits it, so the returned inset remains 0 and focused content can be covered by the keyboard.

**Suggested fix:**
Use keyboardWillChangeFrame on iOS and keyboardDidShow/keyboardDidHide (or platform-appropriate frame events) on Android, computing the inset from endCoordinates and resetting it to 0 when the keyboard hides.

## F-a6a207b24a34ca7b3d7a — P3 — Movement is only tracked while exactly one finger is down (tap.fingers === 1 && touches.length === 1). Once two fingers are on the screen no displacem

Status: pending; origin: guru (model)
File: src/layout.ts · line: 26-26
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Movement is only tracked while exactly one finger is down (tap.fingers === 1 && touches.length === 1). Once two fingers are on the screen no displacement is ever recorded, so a fast two-finger drag released within 500ms leaves moved=false and isRevealTap reports a reveal, contradicting the documented rule that scrolls do not count.

**Suggested fix:**
Track movement per active touch (store start coordinates per touch identifier and compare each finger against its own start, or check displacement of any finger by more than 30px) so multi-finger movement also sets moved.

