/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.58.0';

export const NEWS = [{ icon: 'folder', title: 'Folders stay allowed', body: 'Mini-apps can keep access to a folder you pick in Files. Needs the new IPA.' }] as const;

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

const FOLDER = `if (!host.capabilities.folders) return 'FAILED: install the 0.57.0 IPA';
const folder = (await host.folders.list())[0] ?? (await host.folders.pick());
if (!folder) return 'cancelled';
const seen = await host.folders.read(folder.id, 'adhdmaxx-test.txt');
if (seen === null) await host.folders.write(folder.id, 'adhdmaxx-test.txt', 'written by test');
let escape = 'FAILED';
try { await host.folders.read(folder.id, '../x'); } catch (e) { escape = e.code; }
return [folder.name, seen ?? 'file created', (await host.folders.entries(folder.id)).length + ' items', 'escape: ' + escape].join('\\n');`;

const FILES = `if (!host.capabilities.folders) return 'FAILED: install the Phase B IPA';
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
const wait = async (id) => { for (;;) { const j = await host.folders.job(id); if (j.state !== 'running') return j; } };
const zipped = await wait(await host.folders.zip(folder.id, dir, dir + '.zip'));
const unzipped = await wait(await host.folders.unzip(folder.id, dir + '.zip', dir + '-out'));
return ['conflict: ' + conflict, 'zip: ' + zipped.state, 'unzip: ' + unzipped.state, await host.folders.read(folder.id, dir + '-out/a.txt')].join('\\n');`;

const files: MiniApp = { id: 'test-phaseb-files', name: 'Test Phase B Files', kind: 'script', storage: false, folders: true, code: FILES };
const PICKED = `if (!host.capabilities.folders) return 'FAILED: install the Phase B IPA';
const file = (await host.folders.list()).find((f) => f.file) ?? (await host.folders.pickFile());
if (!file) return 'cancelled';
const text = await host.folders.read(file.id, '');
await host.folders.write(file.id, '', (text + '\\nedited').slice(-2000));
return [file.name, JSON.stringify(await host.folders.stat(file.id))].join('\\n');`;
const picked: MiniApp = { id: 'test-phaseb-picked', name: 'Test Phase B Picked file', kind: 'script', storage: false, folders: true, code: PICKED };

const app: MiniApp = { id: 'test-0570-folders', name: 'Test 0.57.0 Folders', kind: 'script', storage: false, folders: true, code: FOLDER };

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
];
