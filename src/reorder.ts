/** SwiftUI's move: `to` is a position in the list before the moved rows leave it. */
export function moveItems<T>(items: T[], from: number[], to: number): T[] {
  const moved = items.filter((_, i) => from.includes(i));
  const rest = items.filter((_, i) => !from.includes(i));
  rest.splice(to - from.filter((i) => i < to).length, 0, ...moved);
  return rest;
}
