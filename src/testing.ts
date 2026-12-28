/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.60.1';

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
