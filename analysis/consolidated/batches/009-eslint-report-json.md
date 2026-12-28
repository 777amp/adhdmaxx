# Batch 009: eslint-report.json

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-92cd79d06751f7d085db — P2 — src/code-editor.tsx reads histories.current during render and captures that history value for the undo/redo handler. Mutations of histories.current th

Status: pending; origin: guru (model)
File: eslint-report.json · line: 469
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
src/code-editor.tsx reads histories.current during render and captures that history value for the undo/redo handler. Mutations of histories.current that do not coincide with a re-render (for example a no-op write, move, or forget) leave step using a stale history, which can produce incorrect undo/redo behavior; this also violates React's ref-during-render rule.

**Suggested fix:**
Read histories.current.get(path) inside the write and step event handlers at event time, or keep history in React state instead of reading the ref during render.

## F-b77d7826c3e0d63f19fa — P3 — Line width is capped at `MAX_WIDTH`, so long logical lines wrap into multiple visual lines, but line numbers and `reveal` still assume one visual line

Status: pending; origin: guru (model)
File: src/code-editor.tsx · line: 50-51,92-100
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Line width is capped at `MAX_WIDTH`, so long logical lines wrap into multiple visual lines, but line numbers and `reveal` still assume one visual line per logical line (`line * lineHeight`). In files with long lines, subsequent line numbers become misaligned and scroll-to-line/jump positioning lands at the wrong vertical offset.

**Suggested fix:**
Account for soft-wrapped visual rows when rendering line numbers and computing `reveal` offsets, or avoid line wrapping by using a rendering approach that does not cap the text width.

