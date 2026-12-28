/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.7';

export const NEWS = [{ icon: 'arrow.up.left.and.arrow.down.right', title: 'Bigger calls', body: 'Network responses, clipboard, folders, run state and script results can now be up to 10 MB.' }] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string | Uint8Array }[];
  expect?: string;
  /** A URL to copy and open from another app. */
  link?: string;
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

const browseTest: MiniApp = {
  id: 'test-browse',
  name: 'Test 0.63.7 Browse',
  storage: true,
  code: `await host.fs.write('notes/hello.txt', 'hello');
await host.fs.write('top.txt', 'top');
await host.storage.set('greeting', { hi: true });
await host.sql.query('CREATE TABLE IF NOT EXISTS pets (name TEXT)');
await host.sql.query('INSERT INTO pets (name) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM pets)', ['Miso']);
return 'READY';`,
};

const bigTest: MiniApp = {
  id: 'test-big',
  name: 'Test 0.63.7 Big',
  storage: true,
  clipboard: true,
  code: `const big = 'x'.repeat(2000000);
await host.clipboard.write(big);
if ((await host.clipboard.read()).length !== big.length) throw new Error('clipboard cut');
await host.run.save(big);
await host.run.save(null);
return 'BIG OK';`,
};

export const CHECKS: Check[] = [
  {
    area: 'Limits',
    title: '2 MB calls go through',
    steps: ['Tap Run and wait for BIG OK.'],
    pass: 'It returns BIG OK.',
    app: bigTest,
    open: 'run',
    judge: (runs) => (runs.some((r) => r.output.startsWith('BIG OK')) ? 'pass' : undefined),
  },
  {
    area: 'Apps',
    vital: true,
    title: 'Code survives the lighter library',
    steps: ['Tap Open launcher. Open one of your own apps in the editor, change something and save.', 'Duplicate it and run the copy. Then use Export .zip on the original.', 'Force-quit ADHDMaxx, open it again and open both apps.'],
    pass: 'Both have all their code and files, the change is there, and the export works.',
    open: 'home',
  },
  {
    area: 'Saved data',
    title: 'Make something to browse',
    steps: ['Tap Run and wait for READY.'],
    pass: 'It returns READY.',
    app: browseTest,
    open: 'run',
    judge: (runs) => (runs.some((r) => r.output.startsWith('READY')) ? 'pass' : undefined),
  },
  {
    area: 'Saved data',
    after: 'Uses what the check above saved.',
    vital: true,
    title: 'Browse, export and delete',
    steps: ['Tap Open data. Open notes, then hello.txt, and tap Export.', 'Go back and open greeting and pets.', 'Delete top.txt, then leave and open the data again.'],
    pass: 'The file, key and row are shown, the export holds hello, and top.txt stays deleted.',
    app: browseTest,
    open: 'data',
  },
];
