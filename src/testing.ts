/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.70.0';

export const NEWS = [{ icon: 'square.and.arrow.up', title: 'Files and uploads', body: 'Needs the new IPA. Open text files in ADHDMaxx, upload in the background and resume downloads.' }] as const;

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

const starts =
  (word: string) =>
  (runs: Run[]): Mark | undefined =>
    runs.some((r) => r.output.startsWith(word)) ? 'pass' : undefined;

const shareFileApp: MiniApp = {
  id: 'test-share-file',
  name: 'Test 0.70.0 Share',
  storage: true,
  devMode: true,
  code: `await host.fs.write('maxx.txt', 'hello');
return (await host.share({ file: 'maxx.txt' })) ? 'SHARED' : 'DISMISSED';`,
};

const uploadApp: MiniApp = {
  id: 'test-upload',
  name: 'Test 0.70.0 Upload',
  storage: true,
  devMode: true,
  hosts: ['postman-echo.com'],
  code: `await host.fs.write('up.txt', 'maxx');
const id = await host.transfer.upload('https://postman-echo.com/post', 'up.txt');
for (let i = 0; i < 30; i++) {
  const item = (await host.transfer.list()).find(t => t.id === id);
  if (item.status === 'failed') throw new Error(item.error);
  if (item.status === 'done') {
    await host.transfer.remove(id);
    return 'UPLOADED';
  }
  await new Promise(ok => setTimeout(ok, 1000));
}
throw new Error('timed out');`,
};

const findApp: MiniApp = { id: 'test-find', name: 'Maxx Findme', storage: false, devMode: true, links: true, code: `host.ui.render({ type: 'text', value: 'GOT ' + (host.run.input ?? 'nothing') });` };

export const CHECKS: Check[] = [
  { area: 'Share', title: 'Share a file', steps: ['Run it, tap Save to Files, then Save.'], pass: 'SHARED', app: shareFileApp, open: 'run', judge: starts('SHARED') },
  {
    area: 'Share',
    after: 'Uses the maxx.txt file saved by the check above.',
    title: 'Open a text file in ADHDMaxx',
    steps: ['In Files, hold maxx.txt, tap Share, then ADHDMaxx.', 'Tap Send to Maxx Findme.'],
    pass: 'GOT hello',
    app: findApp,
    open: 'home',
  },
  { area: 'Automatic', title: 'Background upload', steps: [], pass: 'UPLOADED', app: uploadApp, open: 'run', judge: starts('UPLOADED') },
];
