import { databaseDirectory } from './documents-native';
/** expo-sqlite is loaded only when the build contains it, so older IPAs keep working. */
import { requireOptionalNativeModule } from 'expo';
import { unavailable } from './core';
import { firstRun, inTurn, type Db, type SqlBridge } from './db';
import { HostError } from './errors';

const MAX_ROWS = 100_000;
const MAX_RESULT = 25_000_000;
/** 4 KB pages: about 1 GB per database. */
const MAX_PAGES = 262_144;

const present = !!requireOptionalNativeModule('ExpoSQLite');
if (!present) {
  unavailable.add('sql');
  unavailable.add('kv');
}
const sqlite = () => require('expo-sqlite') as typeof import('expo-sqlite');
const file = (app: string) => `app-${app.replace(/[^\w-]/g, (c) => `_${c.charCodeAt(0)}_`)}.db`;
const open = new Map<string, Promise<import('expo-sqlite').SQLiteDatabase>>();

const connect = (app: string) => {
  let db = open.get(app);
  if (!db) {
    db = Promise.resolve(databaseDirectory())
      .then((directory) => sqlite().openDatabaseAsync(file(app), {}, directory))
      .then(async (d) => {
        await d.execAsync(`PRAGMA max_page_count = ${MAX_PAGES}`);
        return d;
      });
    db.catch(() => open.delete(app));
    open.set(app, db);
  }
  return db;
};

export const sqlBridge: SqlBridge | null = present
  ? {
      async open(app): Promise<Db> {
        const db = await connect(app);
        return {
          async run(sql, params) {
            const statement = await db.prepareAsync(sql);
            try {
              const { result, rows: found } = await firstRun(statement as unknown as Parameters<typeof firstRun>[0], params);
              const rows: Record<string, unknown>[] = [];
              let size = 0;
              for await (const row of found ?? []) {
                if (Object.values(row).some((v) => v instanceof Uint8Array)) throw new HostError('invalid', 'Blob columns are not supported; use hex() or text');
                size += JSON.stringify(row).length;
                if (rows.length >= MAX_ROWS || size > MAX_RESULT) throw new HostError('limit', `Result is over ${MAX_ROWS} rows or ${MAX_RESULT} characters; use LIMIT`);
                rows.push(row);
              }
              const { changes, lastInsertRowId } = result as unknown as { changes: number; lastInsertRowId: number };
              return { rows, changes, lastId: lastInsertRowId };
            } finally {
              await statement.finalizeAsync();
            }
          },
          transaction: (work) => db.withTransactionAsync(work),
        };
      },
      remove: (app) =>
        inTurn(app, async () => {
          const db = await connect(app);
          open.delete(app);
          await db.closeAsync();
          await sqlite().deleteDatabaseAsync(file(app), await databaseDirectory());
        }),
    }
  : null;
