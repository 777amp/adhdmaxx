/** host.sql and host.kv: one SQLite database per mini-app. The engine is injected. */
import { HostError } from './errors.ts';
import { CALL_MAX } from './limits.ts';

export type Result = { rows: Record<string, unknown>[]; changes: number; lastId: number };
export type Db = {
  run(sql: string, params: unknown[]): Promise<Result>;
  transaction(work: () => Promise<void>): Promise<void>;
};
export type SqlBridge = { open(app: string): Promise<Db>; remove(app: string): Promise<void> };

const MAX_SQL = 20_000;
const MAX_STATEMENTS = 100;

/** One operation at a time per database, so nothing lands inside another call's transaction. */
const queues = new Map<string, Promise<unknown>>();
export function inTurn<T>(app: string, job: () => Promise<T>): Promise<T> {
  const next = (queues.get(app) ?? Promise.resolve()).then(job, job);
  queues.set(app, next);
  return next;
}

/** Refuses anything that could reach another file or leave a transaction open. */
export function checkSql(sql: unknown): string {
  if (typeof sql !== 'string' || !sql.trim() || sql.length > MAX_SQL) throw new HostError('invalid', `Expected SQL of at most ${MAX_SQL} characters`);
  // Literals, quoted names and comments are blanked before looking for keywords.
  const bare = sql.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g, ' ').trim();
  if (/\b(attach|detach|vacuum|pragma|load_extension)\b/i.test(bare)) throw new HostError('permission', 'ATTACH, DETACH, VACUUM, PRAGMA and extensions are not allowed');
  if (/^(begin|commit|end|rollback|savepoint|release)\b/i.test(bare)) throw new HostError('invalid', 'Use sql.batch for transactions');
  if (/;\s*[^\s;]/.test(bare)) throw new HostError('invalid', 'One statement per call');
  return sql;
}

const params = (value: unknown) => {
  const list = value ?? [];
  if (!Array.isArray(list) || list.length > 100 || !list.every((v) => v === null || ['string', 'number', 'boolean'].includes(typeof v)))
    throw new HostError('invalid', 'params is an array of at most 100 strings, numbers, booleans or nulls');
  return list as unknown[];
};

type Statement = {
  executeAsync(params: unknown[]): Promise<AsyncIterable<Record<string, unknown>>>;
  getColumnNamesAsync(): Promise<string[]>;
};

/** Iterating a write (no columns) would step it again, so expo-sqlite would run it twice. */
export async function firstRun(statement: Statement, params: unknown[]) {
  const result = await statement.executeAsync(params);
  const rows = (await statement.getColumnNamesAsync()).length ? result : null;
  return { result, rows };
}

async function run(db: Db, sql: string, values: unknown[]) {
  try {
    return await db.run(sql, values);
  } catch (e) {
    if (e instanceof HostError) throw e;
    const message = e instanceof Error ? e.message : String(e);
    throw new HostError(/full/i.test(message) ? 'limit' : 'invalid', message);
  }
}

export async function dbCall(bridge: SqlBridge | null, app: string, method: string, key: string, value?: unknown): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'SQLite needs the ADHDMaxx development build');
  const args = (value ?? {}) as Record<string, unknown>;
  return inTurn(app, async () => {
    const db = await bridge.open(app);
    if (method === 'sql.query') return run(db, checkSql(args.sql), params(args.params));
    if (method === 'sql.batch') {
      const list = value;
      if (!Array.isArray(list) || !list.length || list.length > MAX_STATEMENTS) throw new HostError('invalid', `Expected 1 to ${MAX_STATEMENTS} statements`);
      const checked = list.map((s: unknown) => {
        const [sql, values] = Array.isArray(s) ? s : [s];
        return [checkSql(sql), params(values)] as const;
      });
      let changes = 0;
      await db.transaction(async () => {
        for (const [sql, values] of checked) changes += (await run(db, sql, values)).changes;
      });
      return { changes };
    }
    if (method === 'sql.migrate') {
      if (!Array.isArray(value) || value.length > MAX_STATEMENTS) throw new HostError('invalid', `Expected at most ${MAX_STATEMENTS} migration steps`);
      const steps = value.map(checkSql);
      const from = Number((await run(db, 'PRAGMA user_version', [])).rows[0]?.user_version ?? 0);
      if (from > steps.length) throw new HostError('conflict', `The database is at version ${from}, newer than these ${steps.length} steps`);
      if (from < steps.length)
        await db.transaction(async () => {
          for (const [i, sql] of steps.slice(from).entries())
            await run(db, sql, []).catch((e: HostError) => {
              throw new HostError(e.code, `Migration step ${from + i + 1} failed on a version ${from} database: ${e.message}`);
            });
          await run(db, `PRAGMA user_version = ${steps.length}`, []);
        });
      return steps.length;
    }
    await run(db, 'CREATE TABLE IF NOT EXISTS _kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)', []);
    if (method === 'kv.keys') return (await run(db, 'SELECT key FROM _kv ORDER BY key LIMIT 100000', [])).rows.map((r) => r.key);
    if (!key) throw new HostError('invalid', 'Expected a key');
    if (method === 'kv.get') {
      const row = (await run(db, 'SELECT value FROM _kv WHERE key = ?', [key])).rows[0];
      return row ? JSON.parse(String(row.value)) : null;
    }
    if (method === 'kv.remove') return (await run(db, 'DELETE FROM _kv WHERE key = ?', [key])).changes > 0;
    const text = JSON.stringify(value ?? null);
    if (text.length > CALL_MAX) throw new HostError('limit', `A value is at most ${CALL_MAX} characters of JSON`);
    await run(db, 'INSERT INTO _kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, text]);
    return null;
  });
}
