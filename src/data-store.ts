/** host.storage and host.fs as SQLite rows, so a write costs its own size and not the whole app's data. */
import type { Db } from './db.ts';
import { HostError } from './errors.ts';
import { checkPath } from './fs.ts';
import { ENTRIES_MAX, FS_DATA_MAX, mb, STORAGE_MAX } from './limits.ts';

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

/** Moves what 0.63 and earlier kept as one JSON map. The marker commits with the rows, so it happens once. */
export async function prepare(db: Db, space: Space, old: () => Promise<Record<string, unknown>>) {
  await db.run('CREATE TABLE IF NOT EXISTS entries (space TEXT NOT NULL, k TEXT NOT NULL, size INTEGER NOT NULL, v TEXT NOT NULL, PRIMARY KEY (space, k))', []);
  await db.run('CREATE INDEX IF NOT EXISTS sizes ON entries (space, size)', []);
  await db.run('CREATE TABLE IF NOT EXISTS moved (space TEXT PRIMARY KEY)', []);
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
  const where = [space, JSON.stringify(key)];
  if (action === 'get' || action === 'read') {
    const row = (await db.run('SELECT v FROM entries WHERE space = ? AND k = ?', where)).rows[0];
    return row ? JSON.parse(String(row.v)) : null;
  }
  const remove = () => db.run('DELETE FROM entries WHERE space = ? AND k = ?', where);
  if (action === 'remove') return (await remove()).changes > 0;
  if (space === 'fs' && typeof value !== 'string') throw new HostError('invalid', 'host.fs.write needs a string');
  if (value === undefined) {
    await remove();
    return null;
  }
  const text = JSON.stringify(value);
  const all = (await db.run('SELECT COUNT(*) AS n, COALESCE(SUM(size), 0) AS total FROM entries WHERE space = ?', [space])).rows[0]!;
  const old = (await db.run('SELECT size FROM entries WHERE space = ? AND k = ?', where)).rows[0];
  if (Number(all.n) + (old ? 0 : 1) > ENTRIES_MAX || Number(all.total) - Number(old?.size ?? 0) + key.length + text.length > QUOTAS[space])
    throw new HostError('limit', `${space === 'fs' ? 'File storage' : 'Storage'} quota exceeded (limit ${mb(QUOTAS[space])}, ${ENTRIES_MAX} entries)`);
  await put(db, space, key, text);
  return null;
}
