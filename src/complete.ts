/** Host API completions for the code editor, taken from the SDK reference. */
import { REFERENCE } from './reference.ts';

const CALLS = REFERENCE.flatMap((g) => g.calls.map(([call]) => call.replace(/^await /, '')));

export type Completion = { label: string; insert: string; from: number };

/** Next parts of a `host.` path ending at the cursor. */
export function complete(code: string, cursor: number): Completion[] {
  const typed = /(?<![\w$.])host\.[\w$.]*$/.exec(code.slice(Math.max(0, cursor - 80), cursor))?.[0];
  if (!typed) return [];
  const dot = typed.lastIndexOf('.') + 1;
  const base = typed.slice(0, dot),
    partial = typed.slice(dot);
  const out = new Map<string, Completion>();
  for (const call of CALLS) {
    if (!call.startsWith(base)) continue;
    const next = /^[\w$]+[.([]?/.exec(call.slice(dot))?.[0];
    if (!next?.startsWith(partial) || next === partial) continue;
    const insert = next.replace('[', '.').replace(/^files\.$/, 'files[');
    out.set(next, { label: next.replace(/[.([]$/, ''), insert, from: cursor - partial.length });
  }
  return [...out.values()];
}
