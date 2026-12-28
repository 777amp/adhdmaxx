/** Pure editing rules for the code editor. */
export type Sel = { start: number; end: number };
export type Edit = { text: string; sel: Sel };
/** `end` is where the last typed character finished; only typing that carries on from there joins its step. */
export type History = { past: string[]; future: string[]; at: number; end?: number };
const UNIT = '  ';

export const FONT_SIZES = { small: 12, medium: 14, large: 17 } as const;
export const INDENTS = { '  ': '2 spaces', '    ': '4 spaces', '\t': 'Tab' } as const;
export type EditorPrefs = { size: keyof typeof FONT_SIZES; indent: keyof typeof INDENTS; lineNumbers: boolean; autoIndent: boolean };

/** Stored preferences with anything missing or unknown replaced by the default. */
export function editorPrefs(saved: Partial<EditorPrefs> = {}): EditorPrefs {
  return {
    size: saved.size && Object.hasOwn(FONT_SIZES, saved.size) ? saved.size : 'medium',
    indent: saved.indent && Object.hasOwn(INDENTS, saved.indent) ? saved.indent : '  ',
    lineNumbers: saved.lineNumbers !== false,
    autoIndent: saved.autoIndent !== false,
  };
}

/** Text kept for undo, per file. */
export const HISTORY_CHARS = 2_000_000;

export const newHistory = (): History => ({ past: [], future: [], at: 0 });

/** Remembers `before`. Quick typing in one place becomes one step. */
export function record(h: History, before: string, after: string, now: number): History {
  if (before === after) return h;
  const at = changeEnd(before, after);
  const typed = after.length - before.length === 1 && !/\s/.test(after[at - 1] ?? '') ? at : undefined;
  if (typed !== undefined && h.end === typed - 1 && now - h.at < 800) return { past: h.past, future: [], at: now, end: typed };
  const past = [...h.past.slice(-99), before];
  let size = past.reduce((n, t) => n + t.length, 0);
  // The newest step is always kept.
  while (past.length > 1 && size > HISTORY_CHARS) size -= past.shift()!.length;
  return { past, future: [], at: now, end: typed };
}

export function undo(h: History, text: string): [History, string] {
  const previous = h.past.at(-1);
  return previous === undefined ? [h, text] : [{ past: h.past.slice(0, -1), future: [...h.future, text], at: 0 }, previous];
}

export function redo(h: History, text: string): [History, string] {
  const next = h.future.at(-1);
  return next === undefined ? [h, text] : [{ past: [...h.past, text], future: h.future.slice(0, -1), at: 0 }, next];
}

/** Where the changed part of `after` ends: the place to put the cursor. */
export function changeEnd(before: string, after: string): number {
  const limit = Math.min(before.length, after.length);
  let start = 0,
    tail = 0;
  while (start < limit && before[start] === after[start]) start++;
  while (tail < limit - start && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  return after.length - tail;
}

/** After a Return, the line keeps its indent, one more after an opening bracket. Null when it was not a Return. */
export function autoIndent(before: string, after: string, cursor: number, unit: string = UNIT): Edit | null {
  if (after.length !== before.length + 1) return null;
  const at = [cursor, cursor - 1, changeEnd(before, after) - 1].find((c) => c >= 0 && after[c] === '\n' && before.slice(0, c) === after.slice(0, c) && before.slice(c) === after.slice(c + 1));
  if (at === undefined) return null;
  const line = before.slice(before.lastIndexOf('\n', at - 1) + 1, at);
  const indent = (at ? /^[ \t]*/.exec(line)![0] : '') + (at && /[{[(]\s*$/.test(line) ? unit : '');
  const pos = at + 1 + indent.length;
  return { text: after.slice(0, at + 1) + indent + after.slice(at + 1), sel: { start: pos, end: pos } };
}

/** Indents (1) or outdents (-1) every line the selection touches. */
export function shift(text: string, { start, end }: Sel, direction: 1 | -1, unit: string = UNIT): Edit {
  const from = start ? text.lastIndexOf('\n', start - 1) + 1 : 0;
  // A selection that ends at the start of a line does not include that line.
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const found = text.indexOf('\n', last);
  const to = found < 0 ? text.length : found;
  const lines = text.slice(from, to).split('\n');
  const next = lines.map((l) => (direction > 0 ? unit + l : l.replace(new RegExp(`^( {1,${unit === '\t' ? 2 : unit.length}}|\t)`), '')));
  const first = next[0]!.length - lines[0]!.length;
  const block = next.join('\n');
  const delta = block.length - (to - from);
  const a = Math.max(from, start + first);
  // Only what changed before the end moves it: an end inside removed indentation stops at its line's start.
  const head = next.at(-1)!;
  const b = end > to ? end + delta : Math.max(from + block.length - head.length, end + delta);
  return { text: text.slice(0, from) + block + text.slice(to), sel: { start: a, end: start === end ? a : Math.max(a, b) } };
}

/** Plain-text matches, ignoring case. */
export function findAll(text: string, query: string): Sel[] {
  if (!query) return [];
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return Array.from(text.matchAll(pattern), (m) => ({ start: m.index, end: m.index + m[0].length }));
}

export const replaceRanges = (text: string, ranges: Sel[], value: string) => [...ranges].reverse().reduce((out, r) => out.slice(0, r.start) + value + out.slice(r.end), text);

/** Zero-based line and column of a position. */
export function place(text: string, pos: number) {
  const before = text.slice(0, pos);
  return { line: before.split('\n').length - 1, column: pos - before.lastIndexOf('\n') - 1 };
}

/** The span of a 1-based line, kept inside the text. */
export function lineRange(text: string, line: number): Sel {
  const lines = text.split('\n');
  const i = Math.min(Math.max(line, 1), lines.length) - 1;
  const start = lines.slice(0, i).reduce((n, l) => n + l.length + 1, 0);
  return { start, end: start + lines[i]!.length };
}

/** Longest line in character cells; tabs and non-ASCII are counted wide so lines never wrap. */
export const widest = (text: string) => text.split('\n').reduce((max, l) => Math.max(max, l.replace(/\t/g, '    ').replace(/[^\x20-\x7e]/g, 'xx').length), 0);
