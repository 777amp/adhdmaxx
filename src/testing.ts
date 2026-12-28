/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.60.2';

export const NEWS = [{ icon: 'cylinder', title: 'Databases and crypto', body: 'Mini-apps get SQLite, key-value storage, encryption and key derivation. Encryption needs the new IPA.' }] as const;

export type Check = {
  area: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string | Uint8Array }[];
  expect?: string;
};

const FOLDER = `if (!host.capabilities.folders) return 'FAILED: install the new IPA';
const folder = (await host.folders.list())[0] ?? (await host.folders.pick());
if (!folder) return 'cancelled';
const seen = await host.folders.read(folder.id, 'adhdmaxx-test.txt');
if (seen === null) await host.folders.write(folder.id, 'adhdmaxx-test.txt', 'written by test');
let escape = 'FAILED';
try { await host.folders.read(folder.id, '../x'); } catch (e) { escape = e.code; }
return [folder.name, seen ?? 'file created', (await host.folders.entries(folder.id)).length + ' items', 'escape: ' + escape].join('\\n');`;

const FILES = `if (!host.capabilities.folders) return 'FAILED: install the new IPA';
const folder = (await host.folders.list()).find((f) => !f.file) ?? (await host.folders.pick());
if (!folder) return 'cancelled';
const dir = 'adhdmaxx-zip';
await host.folders.delete(folder.id, dir, { recursive: true });
await host.folders.delete(folder.id, dir + '.zip');
await host.folders.delete(folder.id, dir + '-out', { recursive: true });
await host.folders.mkdir(folder.id, dir);
const version = await host.folders.write(folder.id, dir + '/a.txt', 'hello '.repeat(1000));
await host.folders.write(folder.id, dir + '/a.txt', 'changed', { ifVersion: version });
let conflict = 'FAILED';
try { await host.folders.write(folder.id, dir + '/a.txt', 'stale', { ifVersion: version }); } catch (e) { conflict = e.code; }
const wait = async (id) => { for (;;) { const j = await host.folders.job(id); if (j.state !== 'running') return j; await new Promise((done) => setTimeout(done, 100)); } };
const zipped = await wait(await host.folders.zip(folder.id, dir, dir + '.zip'));
const unzipped = await wait(await host.folders.unzip(folder.id, dir + '.zip', dir + '-out'));
return ['conflict: ' + conflict, 'zip: ' + zipped.state, 'unzip: ' + unzipped.state, await host.folders.read(folder.id, dir + '-out/a.txt')].join('\\n');`;

const files: MiniApp = { id: 'test-phaseb-files', name: 'Test Phase B Files', kind: 'script', storage: false, folders: true, code: FILES };
const PICKED = `if (!host.capabilities.folders) return 'FAILED: install the new IPA';
const file = (await host.folders.list()).find((f) => f.file) ?? (await host.folders.pickFile());
if (!file) return 'cancelled';
const text = await host.folders.read(file.id, '');
await host.folders.write(file.id, '', (text + '\\nedited').slice(-2000));
return [file.name, JSON.stringify(await host.folders.stat(file.id))].join('\\n');`;
const picked: MiniApp = { id: 'test-phaseb-picked', name: 'Test Phase B Picked file', kind: 'script', storage: false, folders: true, code: PICKED };

const app: MiniApp = { id: 'test-0570-folders', name: 'Test 0.57.0 Folders', kind: 'script', storage: false, folders: true, code: FOLDER };

const STREAM = `if (!host.capabilities.folders) return 'FAILED: install the new IPA';
const dir = (await host.folders.list()).find((f) => !f.file) ?? (await host.folders.pick());
if (!dir) return 'cancelled';
const name = 'adhdmaxx-stream.txt';
await host.folders.writeChunk(dir.id, name, 'aGVsbG8g');
const watch = await host.folders.watch(dir.id, name);
await host.folders.writeChunk(dir.id, name, 'd29ybGQ=', { offset: 6 });
const { changed } = await host.folders.changes(watch);
await host.folders.unwatch(watch);
const piece = await host.folders.readChunk(dir.id, name, { offset: 6 });
const job = await host.folders.hash(dir.id, name);
let status = await host.folders.job(job);
for (let i = 0; i < 100 && status.state === 'running'; i++) {
  await new Promise((done) => setTimeout(done, 100));
  status = await host.folders.job(job);
}
return ['changed: ' + changed, 'piece: ' + piece.data + ' ' + piece.eof, 'sha256: ' + status.result?.sha256?.slice(0, 8)].join('\\n');`;
const stream: MiniApp = { id: 'test-0590-stream', name: 'Test 0.59.0 Streaming', kind: 'script', storage: false, folders: true, code: STREAM };

const CANCEL = `if (!host.capabilities.folders || !host.capabilities.crypto) return 'FAILED: install the new IPA';
const folder = (await host.folders.list()).find((f) => !f.file) ?? (await host.folders.pick());
if (!folder) return 'cancelled';
const dir = 'adhdmaxx-cancel';
await host.folders.delete(folder.id, dir, { recursive: true });
await host.folders.delete(folder.id, dir + '.zip');
await host.folders.mkdir(folder.id, dir);
await host.folders.write(folder.id, dir + '/a.txt', 'x'.repeat(1000));
// Two long jobs fill both native slots, so the ZIP is still queued when cancelled.
const options = { iterations: 2000000 };
const a = await host.crypto.derive('password', btoa('salt'), options);
const b = await host.crypto.derive('password', btoa('salt'), options);
const z = await host.folders.zip(folder.id, dir, dir + '.zip');
await host.folders.cancel(z);
await host.crypto.cancel(a);
await host.crypto.cancel(b);
const wait = async (read) => { for (;;) { const j = await read(); if (j.state !== 'running') return j.state; await new Promise((done) => setTimeout(done, 100)); } };
return ['zip: ' + (await wait(() => host.folders.job(z))), 'derive: ' + (await wait(() => host.crypto.job(a))) + ' ' + (await wait(() => host.crypto.job(b))), 'left behind: ' + ((await host.folders.stat(folder.id, dir + '.zip')) !== null)].join('\\n');`;
const cancel: MiniApp = { id: 'test-0602-cancel', name: 'Test 0.60.2 Cancel jobs', kind: 'script', storage: false, folders: true, code: CANCEL };

const DATA = `if (!host.capabilities.sql) return 'FAILED: this build has no SQLite';
await host.sql.migrate(['CREATE TABLE t (n INTEGER)']);
await host.sql.batch(['DELETE FROM t', ['INSERT INTO t VALUES (?)', [1]], ['INSERT INTO t VALUES (?)', [2]]]);
const { rows } = await host.sql.query('SELECT sum(n) AS total FROM t');
await host.kv.set('greeting', { text: 'hello' });
let blocked = 'no';
try { await host.sql.query("ATTACH 'other.db' AS o"); } catch (e) { blocked = e.code; }
return ['total: ' + rows[0].total, 'kv: ' + (await host.kv.get('greeting')).text, 'blocked: ' + blocked].join('\\n');`;
const data: MiniApp = { id: 'test-0600-data', name: 'Test 0.60.0 Database', kind: 'script', storage: true, code: DATA };

const CRYPTO = `if (!host.capabilities.crypto) return 'FAILED: install the 0.60.0 IPA';
const key = await host.crypto.random(32);
const opened = await host.crypto.decrypt(key, await host.crypto.encrypt(key, btoa('hello')));
const derive = async (iterations) => {
  const began = Date.now();
  const job = await host.crypto.derive('password', btoa('salt'), { iterations });
  let status = await host.crypto.job(job);
  while (status.state === 'running') {
    await new Promise((done) => setTimeout(done, 50));
    status = await host.crypto.job(job);
  }
  return { key: status.result?.key, ms: Date.now() - began };
};
const known = await derive(4096);
const bench = await derive(200000);
let web = 'unavailable';
if (globalThis.crypto?.subtle) {
  const began = Date.now();
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode('password'), 'PBKDF2', false, ['deriveBits']);
  await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode('salt'), iterations: 200000 }, base, 256);
  web = (Date.now() - began) + ' ms';
}
return ['sha256: ' + (await host.crypto.hash(btoa('abc'))).slice(0, 8), 'roundtrip: ' + opened, 'pbkdf2: ' + known.key?.slice(0, 8), '200k native: ' + bench.ms + ' ms, WebCrypto: ' + web].join('\\n');`;
const cryptoApp: MiniApp = { id: 'test-0600-crypto', name: 'Test 0.60.0 Crypto', kind: 'script', storage: false, code: CRYPTO };

export const CHECKS: Check[] = [
  {
    area: 'Folders',
    vital: true,
    title: 'Folder access survives a restart',
    open: 'run',
    steps: ['Tap Run and pick a folder in iCloud Drive.', 'Force-quit ADHDMaxx, reopen it and tap Run again.'],
    pass: 'The second run shows no picker, reads "written by test" and says escape: invalid.',
    app,
  },
  {
    area: 'Folders',
    title: 'Outside edits and removed folders',
    open: 'run',
    steps: ['In Files, edit adhdmaxx-test.txt in that folder, then tap Run.', 'Delete the folder in Files (and from Recently Deleted), then tap Run.'],
    pass: 'The first run shows your edit. The second fails with a message to pick the folder again, without crashing.',
    app,
  },
  {
    area: 'Folders',
    vital: true,
    title: 'Edits, conflicts and ZIP',
    open: 'run',
    steps: ['Tap Run and pick a folder in iCloud Drive.', 'In Files, open the adhdmaxx-zip.zip it made.'],
    pass: 'It shows conflict: conflict, zip: done, unzip: done, changed. Files opens the ZIP.',
    app: files,
  },
  {
    area: 'Folders',
    title: 'Picked file is edited in place',
    open: 'run',
    steps: ['Tap Run and pick a small text file from another Files provider.', 'Open it in Files, then force-quit ADHDMaxx and tap Run again.'],
    pass: 'The file gains "edited" each run and the second run shows no picker.',
    app: picked,
  },
  {
    area: 'Folders',
    title: 'Chunks, watching and hashing',
    open: 'run',
    steps: ['Tap Run and pick a folder in iCloud Drive.'],
    pass: 'It shows changed: true, piece: d29ybGQ= true and sha256: b94d27b9.',
    app: stream,
  },
  {
    area: 'Folders',
    title: 'Cancelling ZIP and key derivation',
    open: 'run',
    steps: ['Tap Run and pick a folder in iCloud Drive.'],
    pass: 'It shows zip: cancelled, derive: cancelled cancelled and left behind: false.',
    app: cancel,
  },
  {
    area: 'Storage',
    vital: true,
    title: 'SQLite and key-value',
    open: 'run',
    steps: ['Tap Run.', 'Tap Run again.'],
    pass: 'Both runs show total: 3, kv: hello and blocked: permission.',
    app: data,
  },
  {
    area: 'Crypto',
    title: 'Encryption, hashing and key derivation',
    open: 'run',
    steps: ['Tap Run.', 'Note the two times in the last line.'],
    pass: 'It shows sha256: ba7816bf, roundtrip: aGVsbG8= and pbkdf2: xeR41ZKI.',
    app: cryptoApp,
  },
];
