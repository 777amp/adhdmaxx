# Batch 034: src/editor.ts

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-330525ce8d421b470e78 — P2 — Undo coalescing only checks whether the current edit is a one-character non-whitespace insertion within 800 ms of the previous edit; it never verifies

Status: pending; origin: guru (model)
File: src/editor.ts · line: 27-31
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Undo coalescing only checks whether the current edit is a one-character non-whitespace insertion within 800 ms of the previous edit; it never verifies that the previous edit was part of the same typing run. A paste, indent, deletion, or caret move followed within 800 ms by one character is therefore merged into the previous undo snapshot. For example, pasting text and then typing one character causes Undo to revert both the paste and the typed character.

**Suggested fix:**
Track whether the last edit was an eligible single-character insertion and its change position in History. Coalesce only when the previous edit was also such an insertion continuing from the same caret position; reset that marker on all other edits, undo, and redo.

## F-bfd7c82dcfc3aad13f12 — P3 — Outdent adjusts the selection end with the total length delta of all touched lines, including characters removed after the selection end. If a selecti

Status: pending; origin: guru (model)
File: src/editor.ts · line: 74-83
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Outdent adjusts the selection end with the total length delta of all touched lines, including characters removed after the selection end. If a selection ends inside the last line's removed indentation, the endpoint becomes incorrect. For two lines '  abc' and '  x', selecting from 0 to 7 and outdenting produces 'abc\nx' but selection end 3, before the newline, instead of 4 at the start of the second line.

**Suggested fix:**
Compute the selection endpoint shift only from changes located before the original end position, or map start/end through per-line indentation changes. When an endpoint lies inside removed indentation, clamp it to the new line start rather than subtracting removals that occurred after it.

