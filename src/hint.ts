/** The test being worked through, kept across screens. */
import { useSyncExternalStore } from 'react';

export type Hint = { title: string; steps: readonly string[]; pass: string; index: number };
let hint: Hint | null = null;
const listeners = new Set<() => void>();
const set = (next: Hint | null) => {
  hint = next;
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Skips a first step that only says to press the button just pressed. */
export const startIndex = (steps: readonly string[]) => (steps.length > 1 && /^Tap (Open [a-z ]+|Run)\.$/.test(steps[0]!) ? 1 : 0);
export const startHint = ({ title, steps, pass }: Omit<Hint, 'index'>) => set({ title, steps, pass, index: startIndex(steps) });
/** Index `steps.length` is the pass criteria. */
export const moveHint = (by: number) => {
  if (hint) set({ ...hint, index: Math.min(hint.steps.length, Math.max(0, hint.index + by)) });
};
export const endHint = () => set(null);
export type Rect = { x: number; y: number; width: number; height: number };
/** The longest target label named in the step, so "Run again" beats "Run". */
export const targetFor = (step: string, labels: readonly string[]) =>
  [...labels].sort((a, b) => b.length - a.length).find((l) => new RegExp(`(^|\\W)${l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|\\W)`).test(step));
/** Beside the target on the side with more room, so it is never covered. */
export const placeBubble = (t: Rect, screen: { width: number; height: number }) => {
  const width = Math.min(300, screen.width - 16);
  const center = t.x + t.width / 2;
  const left = Math.min(Math.max(center - width / 2, 8), screen.width - width - 8);
  const below = t.y + t.height / 2 < screen.height / 2;
  return { width, left, below, arrow: Math.min(Math.max(center - left - 6, 12), width - 24), ...(below ? { top: t.y + t.height + 8 } : { bottom: screen.height - t.y + 8 }) };
};

export const useHint = () => useSyncExternalStore(subscribe, () => hint);
