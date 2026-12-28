/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.4';

export const NEWS = [{ icon: 'square.stack.3d.up', title: 'Each app saved on its own', body: 'Changing one app no longer rewrites all of them. Your apps move over by themselves.' }] as const;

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
  /** A URL to copy and open from another app. */
  link?: string;
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

const dataTest: MiniApp = {
  id: 'test-data',
  name: 'Test 0.63.4 Data',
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
];
