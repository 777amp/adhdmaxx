/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.57.0';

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
];
