/** Pure rules for dragging launcher items into a new order. */

export type DropBounds = { top: number; bottom: number };

/** Folder tiles cannot be dropped into folders; use the final release coordinate. */
export function isFolderDrop(id: string, pageY: number, bounds?: DropBounds) {
  return !!bounds && !id.startsWith('folder:') && pageY >= bounds.top && pageY < bounds.bottom;
}

/** The slot under a point, kept inside the list. */
export function slotAt(x: number, y: number, cellWidth: number, cellHeight: number, columns: number, count: number) {
  const column = Math.min(columns - 1, Math.max(0, Math.floor(x / cellWidth)));
  const row = Math.max(0, Math.floor(y / cellHeight));
  return Math.min(count - 1, row * columns + column);
}

/** Moves one item to a slot. Pinned items stay first, so it cannot cross that boundary. */
export function moveTo<T extends { id: string; pinned?: boolean }>(list: T[], id: string, slot: number): T[] {
  const from = list.findIndex((item) => item.id === id);
  if (from < 0) return list;
  const item = list[from]!;
  const pinned = list.filter((i) => i.pinned).length;
  const to = item.pinned ? Math.min(slot, pinned - 1) : Math.max(slot, pinned);
  if (to === from) return list;
  const next = list.filter((i) => i !== item);
  next.splice(to, 0, item);
  return next;
}
