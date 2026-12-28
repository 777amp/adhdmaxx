export type Level = 'log' | 'warn' | 'error';
export type Place = { file?: string; line?: number };
export type Entry = { level: Level; text: string; at?: Place };
export type Filter = 'all' | 'warn' | 'error';

/** `warn` keeps warnings and errors. The query ignores case. */
export function filterLogs(logs: Entry[], filter: Filter, query: string): Entry[] {
  const q = query.toLowerCase();
  return logs.filter((e) => (filter === 'all' || e.level === 'error' || e.level === filter) && e.text.toLowerCase().includes(q));
}

/** The place named by a TypeScript compile error, such as "lib.ts: ... (3:5)". */
export function compilePlace(message: string): Place | undefined {
  const found = /^(.+?\.[jt]sx?): [\s\S]*\((\d+):\d+\)/.exec(message);
  return found ? { file: /^main\.[jt]s$/.test(found[1]!) ? undefined : found[1], line: Number(found[2]) } : undefined;
}

/** One wording for a guest error, on screen and in a script call's outcome. */
export function errorText(e: { text: string; name?: string; code?: string; file?: string; line?: number; trace?: string[] }): string {
  const at = e.file ? `${e.file}${e.line ? `:${e.line}` : ''}: ` : e.line ? `Line ${e.line}: ` : '';
  const name = e.name && e.name !== 'Error' ? `${e.name}: ` : '';
  // The first frame is already named in front.
  const frames = (e.trace ?? []).filter((f) => f !== `${e.file}:${e.line}`);
  return `${at}${name}${e.text}${e.code ? ` [${e.code}]` : ''}${frames.map((f) => `\n  at ${f}`).join('')}`;
}
