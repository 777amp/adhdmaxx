# Batch 033: src/render.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## G-49508352ed60 — P3 — flex(node) always returns an alignItems key, set to undefined when node.align is absent. In the row style array that later undefined entry overrides t

Status: pending; origin: code-review (model)
File: src/render.tsx · line: 210
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
flex(node) always returns an alignItems key, set to undefined when node.align is absent. In the row style array that later undefined entry overrides the intended alignItems: 'center', so rows without an explicit align stretch their children by default instead of centering them.

**Suggested fix:**
Include alignItems in flex(node) only when node.align is set, e.g. spread ...(node.align ? { alignItems: ALIGN[node.align] } : {}), so it cannot override the row default with undefined.

## G-c1b0d6e11018 — P3 — The image minWidth is tied to node.height. A tall image with height 600 gets minWidth 600, wider than a phone's content area; alignSelf: 'stretch' can

Status: pending; origin: code-review (model)
File: src/render.tsx · line: 225-227
Original: [JSON](../../code-review/51943923475-1/review.json)

**Unverified finding:**
The image minWidth is tied to node.height. A tall image with height 600 gets minWidth 600, wider than a phone's content area; alignSelf: 'stretch' cannot shrink it below minWidth, causing horizontal overflow or clipping.

**Suggested fix:**
Remove the height-derived minWidth (or cap the image with maxWidth: '100%') and let the stretched width determine the image width.

