/** SwiftUI's move: `to` is a position in the list before the moved rows leave it. */
export function moveItems<T>(items: T[], from: number[], to: number): T[] {
  const moved = items.filter((_, i) => from.includes(i));
  const rest = items.filter((_, i) => !from.includes(i));
  rest.splice(to - from.filter((i) => i < to).length, 0, ...moved);
  return rest;
}

/** Drop indexes identify the destination cell. SwiftUI's API expects an insertion boundary. */
export function transferOrder(ids: string[], board: string, index: number, event: { phase: string; source?: string; offset?: number; board?: string; external?: boolean }) {
  if (event.external || !Number.isInteger(index) || index < 0 || index >= ids.length) return;
  const accessible = event.phase === 'move' && (event.offset === 1 || event.offset === -1);
  if (!accessible && (event.phase !== 'drop' || event.board !== board)) return;
  const from = accessible ? index : ids.indexOf(event.source ?? '');
  const to = accessible ? index + event.offset! : index;
  if (from < 0 || to < 0 || to >= ids.length || from === to) return;
  return moveItems(ids, [from], to + (from < to ? 1 : 0));
}
