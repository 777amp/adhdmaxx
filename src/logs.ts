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
