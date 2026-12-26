/** How much of a view the keyboard covers, in window points. */
export const keyboardOverlap = (viewY: number, viewHeight: number, keyboardTop: number) =>
  Math.min(viewHeight, Math.max(0, viewY + viewHeight - keyboardTop));

/** A control's label sizes from its text. `flex: 1` would give it no width inside a row. */
export const CONTROL_LABEL = { flexGrow: 1, flexShrink: 1 } as const;

/** What surrounds a running mini-app. By default nothing: it looks like its own app. */
export function runChrome(s: { dev?: boolean; topBar?: boolean; revealed?: boolean; broken?: boolean; navigation?: boolean }) {
  return {
    header: !!(s.dev || s.topBar || s.revealed || s.broken || s.navigation),
    tools: !!s.dev,
    exit: !s.dev && !!(s.revealed || s.broken),
  };
}

export type Tap = { start: number; fingers: number; x: number; y: number; moved: boolean };
type Touches = { touches: readonly { pageX: number; pageY: number }[]; timestamp: number };

/** Follows one touch sequence, from the first finger down. */
export function trackTap(tap: Tap | null, { touches, timestamp }: Touches): Tap | null {
  const first = touches[0];
  if (!first) return tap;
  if (!tap) return { start: timestamp, fingers: touches.length, x: first.pageX, y: first.pageY, moved: false };
  // Another finger landing changes which touch is first, so movement counts only for a lone finger.
  const moved = tap.moved || (tap.fingers === 1 && touches.length === 1 && Math.hypot(first.pageX - tap.x, first.pageY - tap.y) > 30);
  return { ...tap, fingers: Math.max(tap.fingers, touches.length), moved };
}

/** A short tap with two or more fingers. Scrolls and long presses do not count. */
export const isRevealTap = (tap: Tap | null, end: number) => !!tap && tap.fingers >= 2 && !tap.moved && end - tap.start < 500;
