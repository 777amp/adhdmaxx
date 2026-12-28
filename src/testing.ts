/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.5';

export const NEWS = [{ icon: 'folder', title: 'See what apps saved', body: 'Long-press an app and choose Data to browse, export or delete what it saved.' }] as const;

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

const dataTest: MiniApp = {
  id: 'test-data',
  name: 'Test 0.63.5 Data',
  storage: true,
  code: `const MB = 'x'.repeat(1000000);
const start = Date.now();
const took = () => Date.now() - start + ' ms';
if (!(await host.storage.get('saved'))) {
  for (let i = 0; i < 50; i++) await host.storage.set('part' + i, i + MB);
  const parts = took();
  await host.storage.set('big', MB.repeat(8));
  await host.fs.write('big.txt', MB.repeat(8));
  await host.storage.set('saved', true);
  return 'SAVED 66 MB: 50 writes of 1 MB in ' + parts + ', all in ' + took();
}
let ok = true;
for (let i = 0; i < 50; i++) ok = (await host.storage.get('part' + i)) === i + MB && ok;
ok = (await host.storage.get('big'))?.length === 8000000 && (await host.fs.read('big.txt'))?.length === 8000000 && ok;
return (ok ? 'KEPT' : 'FAILED') + ' 66 MB read in ' + took();`,
};

const browseTest: MiniApp = {
  id: 'test-browse',
  name: 'Test 0.63.5 Browse',
  storage: true,
  code: `await host.fs.write('notes/hello.txt', 'hello');
await host.fs.write('top.txt', 'top');
await host.storage.set('greeting', { hi: true });
await host.sql.query('CREATE TABLE IF NOT EXISTS pets (name TEXT)');
await host.sql.query('INSERT INTO pets (name) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM pets)', ['Miso']);
return 'READY';`,
};

export const CHECKS: Check[] = [
  {
    area: 'Data',
    vital: true,
    title: '66 MB is saved and survives a restart',
    steps: ['Tap Run and wait for SAVED.', 'Force-quit ADHDMaxx, open it again and tap Run here once more.'],
    pass: 'It returns KEPT. The result and timings are recorded for you.',
    app: dataTest,
    open: 'run',
    judge: (runs) => (runs.some((r) => r.output.startsWith('KEPT') && runs.some((s) => s.output.startsWith('SAVED') && s.session !== r.session)) ? 'pass' : undefined),
  },
  {
    area: 'Data',
    vital: true,
    title: 'Data saved before this update is still there',
    steps: ['Open an app or script of yours that had saved something before this update.'],
    pass: 'Everything it saved is still there.',
    open: 'home',
  },
  {
    area: 'Apps',
    vital: true,
    title: 'Your apps survive the move',
    steps: ['Tap Open launcher and check that your apps are listed. Edit one and save.', 'Force-quit ADHDMaxx and open it again.'],
    pass: 'Every app is there with its files, and the edit was kept.',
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
