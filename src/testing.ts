/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.60.3';

export const NEWS = [{ icon: 'checklist', title: 'Clearer tests', body: 'Results read in plain words, steps are numbered and linked tests say what they continue from.' }] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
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

const OK = `const line = (good, text, got) => (good ? '✅ ' + text : '❌ ' + text + ' (got: ' + got + ')');
`;

const FOLDER = OK + `if (!host.capabilities.folders) return 'FAILED: install the new IPA';
const folder = (await host.folders.list())[0] ?? (await host.folders.pick());
if (!folder) return 'cancelled';
let seen;
try { seen = await host.folders.read(folder.id, 'adhdmaxx-test.txt'); }
catch (e) {
  if (e.code !== 'permission') throw e;
  return '✅ The folder is gone and the app noticed.\\nTo use it again, remove it in Permissions and pick it again.';
}
if (seen === null) await host.folders.write(folder.id, 'adhdmaxx-test.txt', 'written by test');
let escape = 'allowed';
try { await host.folders.read(folder.id, '../x'); } catch (e) { escape = e.code; }
return ['Folder: ' + folder.name, seen === null ? 'Created the test file.' : 'The test file says: ' + seen, line(escape === 'invalid', 'Reading outside the folder is blocked', escape)].join('\\n');`;

const PICKED = `if (!host.capabilities.folders) return 'FAILED: install the new IPA';
const file = (await host.folders.list()).find((f) => f.file) ?? (await host.folders.pickFile());
if (!file) return 'cancelled';
const text = await host.folders.read(file.id, '');
await host.folders.write(file.id, '', (text + '\\nedited').slice(-2000));
const count = (await host.folders.read(file.id, '')).split('\\n').filter((l) => l === 'edited').length;
return ['File: ' + file.name, '✅ Saved. The file now has ' + count + ' "edited" line(s).'].join('\\n');`;
const picked: MiniApp = { id: 'test-phaseb-picked', name: 'Test Phase B Picked file', kind: 'script', storage: false, folders: true, code: PICKED };

const app: MiniApp = { id: 'test-0570-folders', name: 'Test 0.57.0 Folders', kind: 'script', storage: false, folders: true, code: FOLDER };

const DATA = OK + `if (!host.capabilities.sql) return 'FAILED: this build has no SQLite';
await host.sql.migrate(['CREATE TABLE t (n INTEGER)']);
await host.sql.batch(['DELETE FROM t', ['INSERT INTO t VALUES (?)', [1]], ['INSERT INTO t VALUES (?)', [2]]]);
const { rows } = await host.sql.query('SELECT sum(n) AS total FROM t');
await host.kv.set('greeting', { text: 'hello' });
let blocked = 'no';
try { await host.sql.query("ATTACH 'other.db' AS o"); } catch (e) { blocked = e.code; }
const text = (await host.kv.get('greeting')).text;
return [line(rows[0].total === 3, 'Database saved and added numbers', rows[0].total), line(text === 'hello', 'Key-value storage works', text), line(blocked === 'permission', 'Opening other databases is blocked', blocked)].join('\\n');`;
const data: MiniApp = { id: 'test-0600-data', name: 'Test 0.60.0 Database', kind: 'script', storage: true, code: DATA };

export const CHECKS: Check[] = [
  {
    area: 'Folders',
    vital: true,
    title: 'Folder access survives a restart',
    open: 'run',
    steps: ["Tap Run and pick a folder in iCloud Drive.", "Force-quit ADHDMaxx, reopen it and tap Run again."],
    pass: "The second run asks for no folder and every line starts with \u2705.",
    app,
  },
  {
    after: "Uses the folder and file from the test above. Do that one first.",
    area: 'Folders',
    title: 'Outside edits and removed folders',
    open: 'run',
    steps: ["In Files, open adhdmaxx-test.txt in that folder, change the words, then tap Run.", "Delete the folder in Files (and from Recently Deleted), then tap Run."],
    pass: "The first run shows your new words. The second says \u2705 the folder is gone.",
    app,
  },
  {
    area: 'Folders',
    title: 'Picked file is edited in place',
    open: 'run',
    steps: ["Tap Run and pick a small text file.", "Force-quit ADHDMaxx, reopen it and tap Run again.", "Open the file in Files."],
    pass: "The second run asks for no file, the count goes up by one and the file ends with \"edited\".",
    app: picked,
  },
  {
    area: 'Storage',
    vital: true,
    title: 'SQLite and key-value',
    open: 'run',
    steps: ["Tap Run.", "Tap Run again."],
    pass: "Every line starts with \u2705 on both runs.",
    app: data,
  },
];
