/** How much of a view the keyboard covers, in window points. */
export const keyboardOverlap = (viewY: number, viewHeight: number, keyboardTop: number) =>
  Math.min(viewHeight, Math.max(0, viewY + viewHeight - keyboardTop));
