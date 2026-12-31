import { cryptoCall, releaseCrypto } from '../src/crypto.ts';
import { checkSql, dbCall, firstRun, type Db } from '../src/db.ts';
import { denied, guestHtml, unavailable, parseEvent } from '../src/core.ts';
import { readCapped } from '../src/read-capped.ts';

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dataCall, prepare } from '../src/data-store.ts';
import { CALL_MAX } from '../src/limits.ts';
import { strToU8, unzipSync } from 'fflate';
import { fsApply, storageApply } from '../src/fs.ts';
import { deviceCall, type Native } from '../src/device.ts';
import { folderCall, MAX_ACTIVE_JOBS, releaseFolders, type FolderBridge, type Grant } from '../src/folders.ts';
import { clearSecrets, secretCall } from '../src/secrets.ts';
import { shelf } from '../src/library.ts';
import { asText, expandFileSelection, exportName, level, quoteName, zipFiles } from '../src/data-browse.ts';
import { vaultOf, coded } from './support/helpers.ts';

function fakeFolders() {
  const saved: Record<string, Grant[]> = {};
  const log: unknown[][] = [];
  let next = 0;
  const bridge: FolderBridge = {
    pick: async () => ({ bookmark: 'd', name: 'Docs' }),
    pickFile: async () => ({ bookmark: 'f', name: 'a.txt' }),
    run: async (...args) => {
      log.push(args);
      if (args[4].ifVersion === 'old') throw Object.assign(new Error('changed'), { code: 'conflict' });
      return { value: 'v2' };
    },
    start: async (...args) => {
      log.push(args);
      return `job${++next}`;
    },
    job: async () => ({ state: 'running' }),
    cancel: async (id) => {
      log.push(['cancel', id]);
    },
    watch: async () => `watch${++next}`,
    changes: async () => ({ changed: true, version: 'v' }),
    unwatch: async (id) => {
      log.push(['unwatch', id]);
    },
  };
  const store = {
    load: async (a: string) => saved[a] ?? [],
    change: async (a: string, fn: (g: Grant[]) => Grant[]) => {
      saved[a] = fn(saved[a] ?? []);
    },
  };
  const call = (app: string, method: string, id = '', value?: unknown) => folderCall(bridge, store, app, method, id, value);
  return { bridge, log, call };
}
const hostCode = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
const memoryDb = async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const sql = new DatabaseSync(':memory:');
  return {
    async run(text: string, params: unknown[]) {
      const statement = sql.prepare(text);
      if (/^SELECT/.test(text)) return { rows: statement.all(...(params as string[])) as Record<string, unknown>[], changes: 0, lastId: 0 };
      return { rows: [], changes: Number(statement.run(...(params as string[])).changes), lastId: 0 };
    },
    async transaction(work: () => Promise<void>) {
      sql.exec('BEGIN');
      try {
        await work();
        sql.exec('COMMIT');
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    },
  };
};
test('secrets are scoped to one app and cleared with it', async () => {
  const map = new Map<string, any>();
  const vault = vaultOf(map);
  await secretCall(vault, 'a', 'secrets.set', 'k', 'v');
  assert.equal(await secretCall(vault, 'b', 'secrets.get', 'k'), null);
  await assert.rejects(secretCall(vault, 'a', 'secrets.get', '../k'), /names/);
  await clearSecrets(vault, 'a');
  assert.equal(await secretCall(vault, 'a', 'secrets.get', 'k'), null);
});
test('host.fs stays inside the app and within quota', () => {
  assert.throws(() => fsApply({}, 'fs.write', '../x', ''), /Bad file path/);
  assert.throws(() => fsApply({}, 'fs.write', 'a', 1), /string/);
  assert.throws(() => fsApply({}, 'fs.write', 'a', 'x'.repeat(1_000_001)), /quota/);
  assert.equal(fsApply({}, 'fs.read', 'constructor').result, null);
});
test('a capped read refuses before loading, and after when the size is unknown', async () => {
  let reads = 0;
  const file = (size: number | null) => ({
    size,
    bytes: async () => {
      reads++;
      return new Uint8Array(5);
    },
  });
  await assert.rejects(readCapped(file(9), 4, 'big'), /big/);
  assert.equal(reads, 0);
  await assert.rejects(readCapped(file(null), 4, 'big'), /big/);
  assert.equal((await readCapped(file(null), 5, 'big')).length, 5);
});
test('storage and secrets can be listed and removed', async () => {
  assert.deepEqual(storageApply({ b: 1, a: 2 }, 'storage.keys', '').result, ['a', 'b']);
  assert.equal(storageApply({}, 'storage.remove', 'a').result, false);
  const vault = vaultOf();
  await secretCall(vault, 'x', 'secrets.set', 'k', 'v');
  assert.deepEqual(await secretCall(vault, 'x', 'secrets.list', ''), ['k']);
  assert.equal(await secretCall(vault, 'x', 'secrets.remove', 'k'), true);
  assert.equal(await secretCall(vault, 'x', 'secrets.remove', 'k'), false);
});
test('quotas refuse the write, keep the old data and allow the next one', async () => {
  const kept = { a: 'x' };
  assert.throws(() => fsApply(kept, 'fs.write', 'b', 'x'.repeat(1_100_000)), coded('limit'));
  assert.throws(() => storageApply(kept, 'storage.set', 'b', 'x'.repeat(1_100_000)), coded('limit'));
  assert.deepEqual(kept, { a: 'x' });
  assert.equal(fsApply(kept, 'fs.write', 'b', 'y').next?.b, 'y');
  const vault = vaultOf();
  for (let i = 0; i < 20; i++) await secretCall(vault, 'a', 'secrets.set', `n${i}`, 'v');
  await assert.rejects(secretCall(vault, 'a', 'secrets.set', 'more', 'v'), coded('limit'));
  await secretCall(vault, 'a', 'secrets.set', 'n0', 'w');
  assert.equal(await secretCall(vault, 'b', 'secrets.get', 'n0'), null);
});
test('folders: per-app grants, safe paths, stale bookmarks and missing native module', async () => {
  const code = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
  const saved: Record<string, Grant[]> = {};
  const store = {
    load: async (a: string) => saved[a] ?? [],
    change: async (a: string, fn: (g: Grant[]) => Grant[]) => {
      saved[a] = fn(saved[a] ?? []);
    },
  };
  const ran: string[] = [];
  const bridge: FolderBridge = {
    watch: async () => 'w',
    changes: async () => ({ changed: false, version: '' }),
    unwatch: async () => {},
    pick: async () => ({ bookmark: 'old', name: 'Docs' }),
    pickFile: async () => ({ bookmark: 'f', name: 'a.txt' }),
    start: async () => 'job',
    job: async () => ({ state: 'done' }),
    cancel: async () => {},
    run: async (bookmark, op, path) => {
      ran.push(`${bookmark} ${op} ${path}`);
      if (path === 'gone') throw Object.assign(new Error('lost'), { code: 'permission' });
      return { value: 'hi', bookmark: bookmark === 'old' ? 'new' : undefined };
    },
  };
  const call = (app: string, method: string, id = '', value?: unknown) => folderCall(bridge, store, app, method, id, value);
  const { id } = (await call('a', 'folders.pick')) as { id: string };
  assert.deepEqual(await call('a', 'folders.list'), [{ id, name: 'Docs' }]);
  await assert.rejects(call('b', 'folders.read', id, 'x'), code('permission'));
  for (const path of ['../x', '/x', 'a//b', '']) await assert.rejects(call('a', 'folders.read', id, path), code('invalid'), path);
  assert.deepEqual(ran, []);
  assert.equal(await call('a', 'folders.read', id, 'x'), 'hi');
  await call('a', 'folders.entries', id);
  assert.deepEqual(ran, ['old read x', 'new entries ']);
  await assert.rejects(call('a', 'folders.read', id, 'gone'), code('permission'));
  assert.equal(await call('a', 'folders.remove', id), true);
  await assert.rejects(folderCall(null, store, 'a', 'folders.list', ''), code('unsupported'));
  unavailable.add('folders');
  assert.doesNotMatch(guestHtml(''), /"folders":3/);
  unavailable.delete('folders');
  assert.match(guestHtml(''), /"folders":3/);
});
test('folders: file grants, edits and conflicts', async () => {
  const { call, log } = fakeFolders();
  const file = (await call('a', 'folders.pickFile')) as { id: string };
  const dir = (await call('a', 'folders.pick')) as { id: string };
  assert.equal(await call('a', 'folders.write', file.id, { path: '', text: 't' }), 'v2');
  await assert.rejects(call('a', 'folders.read', file.id, 'x'), hostCode('invalid'));
  await assert.rejects(call('a', 'folders.delete', file.id, { path: '' }), hostCode('invalid'));
  await assert.rejects(call('a', 'folders.write', dir.id, { path: 'x', text: 't', ifVersion: 'old' }), hostCode('conflict'));
  await assert.rejects(call('a', 'folders.move', dir.id, { path: 'x', to: '../y' }), hostCode('invalid'));
  await assert.rejects(call('a', 'folders.delete', dir.id, { path: '' }), hostCode('invalid'));
  log.length = 0;
  await call('a', 'folders.delete', dir.id, { path: 'x', recursive: true });
  assert.deepEqual(log, [['d', 'delete', 'x', null, { recursive: '1' }]]);
});
test('folders: jobs belong to their mini-app, are capped and released', async () => {
  const { bridge, call, log } = fakeFolders();
  const { id } = (await call('j', 'folders.pick')) as { id: string };
  const zip = () => call('j', 'folders.zip', id, { path: '', to: 'a.zip' });
  const first = (await zip()) as string;
  await assert.rejects(call('other', 'folders.job', first), hostCode('invalid'));
  await assert.rejects(call('other', 'folders.cancel', first), hostCode('invalid'));
  await assert.rejects(call('j', 'folders.unzip', id, { path: 'a.zip', to: '../out' }), hostCode('invalid'));
  await zip();
  await zip();
  await zip();
  await assert.rejects(zip(), hostCode('limit'));
  log.length = 0;
  releaseFolders(bridge, 'j');
  assert.equal(log.length, MAX_ACTIVE_JOBS);
  await assert.rejects(call('j', 'folders.job', first), hostCode('invalid'));
});
test('folders: chunks are bounded; hashes and watches belong to their mini-app', async () => {
  const { bridge, call, log } = fakeFolders();
  const { id } = (await call('w', 'folders.pickFile')) as { id: string };
  await call('w', 'folders.readChunk', id, { path: '' });
  assert.deepEqual(log.at(-1)?.[4], { offset: '0', length: '65536' });
  for (const value of [
    { path: '', length: 262145 },
    { path: '', offset: -1 },
  ])
    await assert.rejects(call('w', 'folders.readChunk', id, value), hostCode('invalid'));
  await assert.rejects(call('w', 'folders.writeChunk', id, { path: '', data: 'no!' }), hostCode('invalid'));
  await call('w', 'folders.writeChunk', id, { path: '', data: 'aGk=', offset: 2 });
  await call('w', 'folders.hash', id, '');
  assert.equal(log.at(-1)?.[1], 'hash');
  const watch = (await call('w', 'folders.watch', id, '')) as string;
  await assert.rejects(call('x', 'folders.changes', watch), hostCode('invalid'));
  assert.deepEqual(await call('w', 'folders.changes', watch), { changed: true, version: 'v' });
  releaseFolders(bridge, 'w');
  assert.deepEqual(log.at(-1), ['unwatch', watch]);
  await assert.rejects(call('w', 'folders.changes', watch), hostCode('invalid'));
});
test('SQL stays inside its own database', () => {
  const code = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
  for (const sql of ["ATTACH 'x.db' AS x", '/* a */ detach x', "VACUUM INTO 'y'", 'PRAGMA max_page_count = 9', 'SELECT load_extension(1)']) assert.throws(() => checkSql(sql), code('permission'), sql);
  assert.throws(() => checkSql('COMMIT'), code('invalid'));
  assert.throws(() => checkSql('SELECT 1; SELECT 2'), code('invalid'));
  assert.equal(checkSql("SELECT 'attach; pragma' AS note;"), "SELECT 'attach; pragma' AS note;");
});
test('migrations run only the new steps and refuse a newer database', async () => {
  let version = 1;
  const ran: string[] = [];
  const db: Db = {
    run: async (sql) => {
      ran.push(sql);
      const set = /^PRAGMA user_version = (\d+)$/.exec(sql);
      if (set) version = Number(set[1]);
      return { rows: sql === 'PRAGMA user_version' ? [{ user_version: version }] : [], changes: 0, lastId: 0 };
    },
    transaction: (work) => work(),
  };
  const bridge = { open: async () => db, remove: async () => {} };
  assert.equal(await dbCall(bridge, 'm', 'sql.migrate', '', ['CREATE TABLE a (n)', 'CREATE TABLE b (n)']), 2);
  assert.ok(!ran.includes('CREATE TABLE a (n)') && ran.includes('CREATE TABLE b (n)'));
  await assert.rejects(dbCall(bridge, 'm', 'sql.migrate', '', ['CREATE TABLE a (n)']), { code: 'conflict' });
});
test('crypto jobs belong to their mini-app and end with it', async () => {
  const cancelled: string[] = [];
  let next = 0;
  const bridge = { crypto: async () => '', derive: async () => `job${++next}`, job: async () => ({ state: 'running' }), cancel: async (id: string) => void cancelled.push(id) };
  const args = { password: 'p', salt: '' };
  const job = (await cryptoCall(bridge, 'c', 'crypto.derive', '', args)) as string;
  await assert.rejects(cryptoCall(bridge, 'other', 'crypto.job', job), { code: 'invalid' });
  for (let i = 0; i < 3; i++) await cryptoCall(bridge, 'c', 'crypto.derive', '', args);
  await assert.rejects(cryptoCall(bridge, 'c', 'crypto.derive', '', args), { code: 'limit' });
  releaseCrypto(bridge, 'c');
  assert.equal(cancelled.length, 4);
});
test('a failed migration names its step and database version', async () => {
  const db: Db = {
    run: async (sql) => {
      if (sql.startsWith('CREATE TABLE t')) throw new Error('table t already exists');
      return { rows: [], changes: 0, lastId: 0 };
    },
    transaction: (work) => work(),
  };
  const bridge = { open: async () => db, remove: async () => {} };
  await assert.rejects(dbCall(bridge, 'm', 'sql.migrate', '', ['CREATE TABLE t (n)']), /step 1 failed on a version 0 database/);
});
test('a statement without columns is never iterated, so it runs once', async () => {
  const statement = (columns: string[]) => ({ executeAsync: async () => (async function* () {})(), getColumnNamesAsync: async () => columns });
  assert.equal((await firstRun(statement([]), [])).rows, null);
  assert.ok((await firstRun(statement(['n']), [])).rows);
});
test('saved data moves to rows once and is not brought back', async () => {
  const db = await memoryDb();
  const old = async () => ({ a: { n: 1 }, 'nul\0key': 'x\0y' });
  await prepare(db, 'storage', old);
  assert.deepEqual(await dataCall(db, 'storage', 'storage.keys', ''), ['a', 'nul\0key']);
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'nul\0key'), 'x\0y');
  assert.equal(await dataCall(db, 'storage', 'storage.remove', 'a'), true);
  await prepare(db, 'storage', old);
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'a'), null);
  // The two spaces are apart.
  await prepare(db, 'fs', async () => ({ 'n.txt': 'old' }));
  assert.equal(await dataCall(db, 'fs', 'fs.read', 'n.txt'), 'old');
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'n.txt'), null);
  await assert.rejects(dataCall(db, 'fs', 'fs.write', '../x', 'y'), { code: 'invalid' });
});
test('a failed move keeps nothing, so it is tried again', async () => {
  const db = await memoryDb();
  const run = db.run;
  db.run = async (text, params) => {
    if (text.startsWith('INSERT INTO moved')) throw new Error('killed');
    return run(text, params);
  };
  await assert.rejects(
    prepare(db, 'storage', async () => ({ a: 1 })),
    /killed/,
  );
  db.run = run;
  await prepare(db, 'storage', async () => ({ a: 2 }));
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'a'), 2);
});
test('data calls may be large, other messages may not', async () => {
  const db = await memoryDb();
  await prepare(db, 'storage', async () => ({}));
  const big = 'x'.repeat(5_000_000);
  await dataCall(db, 'storage', 'storage.set', 'big', big);
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'big'), big);
  const message = (method: string, length: number) => JSON.stringify({ id: 1, method, key: 'k', value: 'x'.repeat(length) });
  assert.ok(parseEvent(message('storage.set', 5_000_000)));
  assert.equal(parseEvent(message('notify.schedule', 200_000)), null);
  assert.equal(parseEvent(message('storage.set', CALL_MAX + 2000)), null);
});
test('the library keeps code apart and a light app cannot overwrite it', async () => {
  const data = new Map<string, string>([
    [
      'library',
      JSON.stringify({
        grid: true,
        apps: [
          { id: 'a', code: '1' },
          { id: 'b', code: '2', files: { f: 'x' }, previous: { code: '0', version: '1' } },
        ],
      }),
    ],
  ]);
  const written: string[] = [];
  const records = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => void (written.push(k), data.set(k, v)),
    multiGet: async (keys: string[]) => keys.map((k) => [k, data.get(k) ?? null] as const),
    multiSet: async (pairs: [string, string][]) => pairs.forEach(([k, v]) => (written.push(k), data.set(k, v))),
    multiRemove: async (keys: string[]) => keys.forEach((k) => data.delete(k)),
  };
  type A = { id: string; code: string; name?: string; files?: Record<string, string>; previous?: { code: string; version?: string }; light?: boolean };
  type L = { grid: boolean; apps: A[] };
  const initial: L = { grid: false, apps: [] };
  const store = shelf<L>(records);
  const moved = await store.read(initial);
  assert.deepEqual(written, ['src:a', 'src:b', 'app:a', 'app:b', 'library']);
  assert.deepEqual(moved.apps[1], { id: 'b', code: '', light: true, previous: { code: '', version: '1' } });
  const b = moved.apps[1]!;
  assert.deepEqual(await store.full(b), { id: 'b', code: '2', files: { f: 'x' }, previous: { code: '0', version: '1' } });

  // Renaming an unloaded app leaves its code alone; writing code to one is refused.
  written.length = 0;
  await store.save({ ...moved, apps: [moved.apps[0]!, { ...b, name: 'B' }] });
  assert.deepEqual(written, ['app:b', 'library']);
  const renamed = (await store.read(initial)).apps[1]!;
  await assert.rejects(store.save({ ...moved, apps: [{ ...renamed, code: 'new' }] }), /before its code was loaded/);
  await assert.rejects(store.save({ ...moved, apps: [{ ...renamed, id: 'copy' }] }), /before its code was loaded/);
  assert.equal((await shelf<L>(records).full(renamed)).code, '2');

  await store.save({ ...moved, apps: [renamed] });
  assert.equal(data.has('src:a'), false);

  // A 0.63.4 record with its code inside is split on first read.
  data.set('library', JSON.stringify({ grid: true, apps: ['old'] }));
  data.set('app:old', JSON.stringify({ id: 'old', code: '9' }));
  const again = shelf<L>(records);
  assert.equal((await again.full((await again.read(initial)).apps[0]!)).code, '9');
  assert.equal(JSON.parse(data.get('app:old')!).code, '');
  data.delete('app:old');
  await assert.rejects(shelf<L>(records).read(initial), /could not be read/);
});
test('saved files are browsed one folder level at a time', () => {
  const paths = ['a.txt', 'n/b.txt', 'n/deep/c.txt', 'nn/d.txt'];
  assert.deepEqual(level(paths, ''), {
    folders: [
      { name: 'n', path: 'n', count: 2 },
      { name: 'nn', path: 'nn', count: 1 },
    ],
    files: [{ name: 'a.txt', path: 'a.txt' }],
  });
  assert.deepEqual(level(paths, 'n'), { folders: [{ name: 'deep', path: 'n/deep', count: 1 }], files: [{ name: 'b.txt', path: 'n/b.txt' }] });
  assert.equal(quoteName('a"b'), '"a""b"');
  assert.equal(exportName('a/b c.json'), 'a_b_c.json');
  assert.equal(asText(undefined), 'null');
  const archive = unzipSync(zipFiles({ 'a.txt': 'hello', 'n/b.txt': 'world' }));
  assert.deepEqual(archive['a.txt'], strToU8('hello'));
  assert.deepEqual(archive['n/b.txt'], strToU8('world'));
  assert.deepEqual(expandFileSelection(['n'], ['a.txt', 'n/b.txt', 'n/deep/c.txt']), ['n/b.txt', 'n/deep/c.txt']);
  assert.deepEqual(expandFileSelection(['a.txt'], ['a.txt', 'n/b.txt']), ['a.txt']);
  assert.deepEqual(expandFileSelection(['a.txt', 'n'], ['a.txt', 'n/b.txt', 'n/deep/c.txt']), ['a.txt', 'n/b.txt', 'n/deep/c.txt']);
});
test('appended files read in pieces and past the call limit', async () => {
  const db = await memoryDb();
  await prepare(db, 'fs', async () => ({ 'old.txt': 'abc' }));
  const fs = (method: string, path: string, value?: unknown) => dataCall(db, 'fs', method, path, value);
  await fs('fs.append', 'old.txt', 'def');
  assert.equal(await fs('fs.read', 'old.txt'), 'abcdef');
  assert.equal(await fs('fs.read', 'old.txt', { offset: 2, length: 3 }), 'cde');
  for (let i = 0; i < 3; i++) await fs('fs.append', 'big', 'x'.repeat(4_000_000) + i);
  assert.equal(await fs('fs.size', 'big'), 12_000_003);
  await assert.rejects(fs('fs.read', 'big'), { code: 'limit' });
  assert.equal(await fs('fs.read', 'big', { offset: 3_999_999, length: 4 }), 'x0xx');
  // A character split across two appends survives.
  await fs('fs.append', 'u', 'a\ud83d');
  await fs('fs.append', 'u', '\ude00');
  assert.equal(await fs('fs.read', 'u'), 'a\u{1f600}');
  await fs('fs.write', 'big', 'new');
  assert.equal(await fs('fs.read', 'big'), 'new');
  assert.equal(await fs('fs.remove', 'old.txt'), true);
  assert.equal(await fs('fs.size', 'old.txt'), null);
  await assert.rejects(fs('fs.read', 'u', { offset: -1 }), { code: 'invalid' });
  assert.equal(fsApply({ a: 'ab' }, 'fs.append', 'a', 'c').next?.a, 'abc');
});
test('host.share({ file }) needs storage and shares only the named file', async () => {
  assert.match(denied({ storage: false }, 'share.file') ?? '', /Storage/);
  assert.equal(denied({ storage: false }, 'share.text'), null);
  const seen: string[] = [];
  const native = { shareFile: async (name: string, text: string) => (seen.push(name, text), true) } as unknown as Native;
  assert.equal(await deviceCall(native, 'share.file', 'out/a.txt', 'hi'), true);
  assert.deepEqual(seen, ['a.txt', 'hi']);
  await assert.rejects(deviceCall(native, 'share.file', 'none', null), /No file/);
});

test('a watch or job returned after the run ends is released immediately', async () => {
  const { bridge, log } = fakeFolders();
  const store = { load: async () => [{ id: 'f', name: 'Docs', bookmark: 'd' }], change: async () => {} };
  for (const method of ['folders.watch', 'folders.hash']) {
    const controller = new AbortController();
    bridge.watch = bridge.start = async () => {
      controller.abort();
      return 'late';
    };
    await assert.rejects(folderCall(bridge, store, 'stopped', method, 'f', 'a.txt', controller.signal), { code: 'cancelled' });
  }
  assert.deepEqual(log, [
    ['unwatch', 'late'],
    ['cancel', 'late'],
  ]);
});
