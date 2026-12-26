/** How much of a view the keyboard covers, in window points. */
export const keyboardOverlap = (viewY: number, viewHeight: number, keyboardTop: number) =>
  Math.min(viewHeight, Math.max(0, viewY + viewHeight - keyboardTop));

/** A control's label sizes from its text. `flex: 1` would give it no width inside a row. */
export const CONTROL_LABEL = { flexGrow: 1, flexShrink: 1 } as const;
