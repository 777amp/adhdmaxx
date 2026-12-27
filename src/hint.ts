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
export const useHint = () => useSyncExternalStore(subscribe, () => hint);
