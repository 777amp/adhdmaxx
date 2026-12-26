# Batch 028: src/code-editor.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## R-c589c965a6d8 — P3 — Repeated unnamed numbers (2)

Status: pending; origin: repolens (heuristic)
File: src/code-editor.tsx · line: 39
Original: [JSON](../../repolens/51943941431-1/review/gate_review_report_review_2026-12-26_1154.json)

**Unverified finding:**
src/code-editor.tsx:39 repeats 2 unnamed numbers (2, 32). 0, 1, and -1 are ignored.

**Suggested fix:**
Repeated unnamed numbers are easier to change under one name each, when the uses mean the same thing. Naming those is a suggestion.

## G-8f4fc5fd7e4b — P3 — The jump uses an untracked 300 ms timeout and marks the jump consumed before it fires. If the user switches file or code changes during that window, t

Status: pending; origin: code-review (model)
File: src/code-editor.tsx · line: 51-57
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The jump uses an untracked 300 ms timeout and marks the jump consumed before it fires. If the user switches file or code changes during that window, the callback still runs with a stale range and code closure and calls setSelection on whichever TextInput is current when it fires, misplacing the cursor and scroll position in the new file; it also does not restore sel.current with the native selection.

**Suggested fix:**
Store the timeout id, clear it from the effect cleanup and on path changes, and only mark the jump consumed after verifying the same jump and path at callback time; reschedule with current code if code changed, and set sel.current together with the native selection.

## G-7d414a01b66a — P3 — Only type() clears the jump flash. Mutations through apply(), such as indent/outdent and find-replace, and through step(), such as undo/redo, leave th

Status: pending; origin: code-review (model)
File: src/code-editor.tsx · line: 73-83
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
Only type() clears the jump flash. Mutations through apply(), such as indent/outdent and find-replace, and through step(), such as undo/redo, leave the flash selection with offsets from before the text shifted, so the highlight is drawn over the wrong characters in the new code until the path changes or typing occurs.

**Suggested fix:**
Call setFlash(null) centrally in apply() and in step() before onChange(text), rather than only in type().

