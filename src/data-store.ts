/** host.storage and host.fs as SQLite rows, so a write costs its own size and not the whole app's data. */
import type { Db } from './db.ts';
import { HostError } from './errors.ts';
import { checkPath, checkRange } from './fs.ts';
import { CALL_MAX, ENTRIES_MAX, FS_DATA_MAX, mb, STORAGE_MAX } from './limits.ts';

export type Space = 'storage' | 'fs';
const QUOTAS: Record<Space, number> = { storage: STORAGE_MAX, fs: FS_DATA_MAX };

/** Keys and values are stored as JSON, so NUL and lone surrogates survive SQLite. `size` comes before `v`. */
const put = (db: Db, space: Space, key: string, value: string) =>
  db.run('INSERT INTO entries (space, k, size, v) VALUES (?, ?, ?, ?) ON CONFLICT(space, k) DO UPDATE SET size = excluded.size, v = excluded.v', [
    space,
    JSON.stringify(key),
    key.length + value.length,
    value,
  ]);

/**
 * A file that was appended to keeps its text in `parts`, and its entry holds only `{ chars }`.
 * `entries.size` still counts everything, so one sum gives the quota.
 */
const PART_MERGE = 262_144;
const addPart = (db: Db, k: string, n: number, chars: number, value: string) =>
  db.run('INSERT INTO parts (k, n, chars, v) VALUES (?, ?, ?, ?) ON CONFLICT(k, n) DO UPDATE SET chars = excluded.chars, v = excluded.v', [k, n, chars, value]);
const dropParts = (db: Db, k: string) => db.run('DELETE FROM parts WHERE k = ?', [k]);

/** Reads only the parts that overlap the range. */
async function slice(db: Db, k: string, offset: number, length: number) {
  const parts = (await db.run('SELECT n, chars FROM parts WHERE k = ? ORDER BY n', [k])).rows;
  let start = 0,
    out = '';
  for (const part of parts) {
    const end = start + Number(part.chars);
    if (end > offset && start < offset + length) {
      const row = (await db.run('SELECT v FROM parts WHERE k = ? AND n = ?', [k, part.n])).rows[0]!;
      out += (JSON.parse(String(row.v)) as string).slice(Math.max(0, offset - start), offset + length - start);
    }
    start = end;
  }
  return out;
}

/** Moves what 0.63 and earlier kept as one JSON map. The marker commits with the rows, so it happens once. */
export async function prepare(db: Db, space: Space, old: () => Promise<Record<string, unknown>>) {
  await db.run('CREATE TABLE IF NOT EXISTS entries (space TEXT NOT NULL, k TEXT NOT NULL, size INTEGER NOT NULL, v TEXT NOT NULL, PRIMARY KEY (space, k))', []);
  await db.run('CREATE INDEX IF NOT EXISTS sizes ON entries (space, size)', []);
  await db.run('CREATE TABLE IF NOT EXISTS moved (space TEXT PRIMARY KEY)', []);
  await db.run('CREATE TABLE IF NOT EXISTS parts (k TEXT NOT NULL, n INTEGER NOT NULL, chars INTEGER NOT NULL, v TEXT NOT NULL, PRIMARY KEY (k, n))', []);
  if ((await db.run('SELECT space FROM moved WHERE space = ?', [space])).rows.length) return;
  const found = Object.entries(await old());
  await db.transaction(async () => {
    for (const [key, value] of found) if (value !== undefined) await put(db, space, key, JSON.stringify(value));
    await db.run('INSERT INTO moved (space) VALUES (?)', [space]);
  });
}

export async function dataCall(db: Db, space: Space, method: string, key: string, value?: unknown): Promise<unknown> {
  const action = method.slice(method.indexOf('.') + 1);
  if (action === 'keys' || action === 'list') return (await db.run('SELECT k FROM entries WHERE space = ?', [space])).rows.map((r) => JSON.parse(String(r.k)) as string).sort();
  if (space === 'fs') checkPath(key);
  const k = JSON.stringify(key);
  const where = [space, k];
  const find = async () => (await db.run('SELECT v FROM entries WHERE space = ? AND k = ?', where)).rows[0];
  if (action === 'get' || action === 'read' || action === 'size') {
    const range = action === 'read' ? checkRange(value) : undefined;
    const row = await find();
    if (!row) return null;
    const held = JSON.parse(String(row.v)) as unknown;
    if (space === 'storage') return held;
    const chars = typeof held === 'string' ? held.length : (held as { chars: number }).chars;
    if (action === 'size') return chars;
    if (!range && chars > CALL_MAX) throw new HostError('limit', `File is over ${mb(CALL_MAX)}; read it in pieces with { offset, length }`);
    const { offset, length } = range ?? { offset: 0, length: chars };
    return typeof held === 'string' ? held.slice(offset, offset + length) : slice(db, k, offset, length);
  }
  const remove = async () => {
    let changes = 0;
    await db.transaction(async () => {
      if (space === 'fs') await dropParts(db, k);
      changes = (await db.run('DELETE FROM entries WHERE space = ? AND k = ?', where)).changes;
    });
    return changes > 0;
  };
  if (action === 'remove') return remove();
  if (space === 'fs' && typeof value !== 'string') throw new HostError('invalid', `host.${method} needs a string`);
  if (value === undefined) {
    await remove();
    return null;
  }
  const text = JSON.stringify(value);
  const all = (await db.run('SELECT COUNT(*) AS n, COALESCE(SUM(size), 0) AS total FROM entries WHERE space = ?', [space])).rows[0]!;
  const old = (await db.run('SELECT size FROM entries WHERE space = ? AND k = ?', where)).rows[0];
  const append = action === 'append' && old !== undefined;
  const size = append ? Number(old.size) + text.length : key.length + text.length;
  if (Number(all.n) + (old ? 0 : 1) > ENTRIES_MAX || Number(all.total) - Number(old?.size ?? 0) + size > QUOTAS[space])
    throw new HostError('limit', `${space === 'fs' ? 'File storage' : 'Storage'} quota exceeded (limit ${mb(QUOTAS[space])}, ${ENTRIES_MAX} entries)`);
  if (!append) {
    await db.transaction(async () => {
      if (space === 'fs') await dropParts(db, k);
      await put(db, space, key, text);
    });
    return null;
  }
  const added = value as string;
  await db.transaction(async () => {
    const held = JSON.parse(String((await find())!.v)) as string | { chars: number };
    let chars: number;
    if (typeof held === 'string') {
      chars = held.length;
      await db.run('INSERT INTO parts (k, n, chars, v) SELECT k, 0, ?, v FROM entries WHERE space = ? AND k = ?', [chars, ...where]);
    } else chars = held.chars;
    const last = (await db.run('SELECT n, chars FROM parts WHERE k = ? ORDER BY n DESC LIMIT 1', [k])).rows[0]!;
    // Small appends share a part, so a log does not become thousands of rows.
    if (Number(last.chars) + added.length <= PART_MERGE) {
      const tail = (await db.run('SELECT v FROM parts WHERE k = ? AND n = ?', [k, last.n])).rows[0]!;
      const joined = (JSON.parse(String(tail.v)) as string) + added;
      await addPart(db, k, Number(last.n), joined.length, JSON.stringify(joined));
    } else await addPart(db, k, Number(last.n) + 1, added.length, text);
    await db.run('UPDATE entries SET size = ?, v = ? WHERE space = ? AND k = ?', [size, JSON.stringify({ chars: chars + added.length }), ...where]);
  });
  return null;
}
