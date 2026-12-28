/** Progress and hand-off between mini-apps. */
import { HostError } from './errors.ts';

export type Progress = { value: number | null; label: string };
/** A value from 0 to 1, with an optional label. Null hides the bar. */
export function parseProgress(message: unknown): Progress | null {
  const { value, label = '' } = (message ?? {}) as { value?: unknown; label?: unknown };
  if (value === null) return null;
  if (typeof value !== 'number' || !(value >= 0 && value <= 1)) throw new HostError('invalid', 'Progress must be from 0 to 1, or null');
  if (typeof label !== 'string' || label.length > 100) throw new HostError('invalid', 'label must be text of at most 100 characters');
  return { value, label };
}

export function findTarget<T extends { id: string; name: string; disabled?: boolean }>(apps: T[], name: string, self: string): T {
  const found = apps.filter((a) => a.name.toLowerCase() === name.trim().toLowerCase() && a.id !== self && !a.disabled);
  if (found.length !== 1) throw new HostError('invalid', found.length ? `Several mini-apps are named ${name}` : `No mini-app named ${name}`);
  return found[0]!;
}

/** Input waiting for the next run of an app. Memory only, so links cannot set it. */
const waiting = new Map<string, unknown>();
export const handoff = {
  set: (id: string, input: unknown) => void waiting.set(id, input),
  take(id: string): unknown {
    const input = waiting.get(id) ?? null;
    waiting.delete(id);
    return input;
  },
};
