# Batch 033: src/arrange-grid.tsx

Review each reported issue against current source before fixing. Preserve unrelated behavior. Fix root causes, add regression tests, run checks, and update statuses.json. Return only changed files. Stop after this batch.

## F-03ad76095e43dbb1cd2f — P2 — slotAt is called with l.order.length, so out-of-range positions are clamped to the last item. The guard only rejects positions below the final row. In

Status: pending; origin: guru (model)
File: src/arrange-grid.tsx · line: 79-82
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
slotAt is called with l.order.length, so out-of-range positions are clamped to the last item. The guard only rejects positions below the final row. In a multi-column grid, tapping an empty cell in the last row has y below that limit, so slotAt returns the last item and empty space starts dragging the last app.

**Suggested fix:**
For the grant path, compute the raw row/column cell index without clamping to the item count, or explicitly reject when the raw cell index is >= l.order.length before using the clamped slot.

## F-8ec2e6eb641cd94fbeae — P3 — Accessibility reordering calls onMove but, unlike drag reordering, never updates local order or live.order. If persistence is asynchronous, the reorde

Status: pending; origin: guru (model)
File: src/arrange-grid.tsx · line: 123
Original: [JSON](../../guru/52261773204-1/findings.json)

**Unverified finding:**
Accessibility reordering calls onMove but, unlike drag reordering, never updates local order or live.order. If persistence is asynchronous, the reorder is not reflected immediately, and multiple accessibility actions can compute from the same stale order and lose moves.

**Suggested fix:**
Compute the moved order, update local order/live.order optimistically, and then call onMove with the new ids, matching the drag release path.

