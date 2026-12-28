/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.10';

export const NEWS = [{ icon: 'doc.on.doc', title: 'Saved-data downloads', body: 'Select files or folders to download a ZIP, or copy the full contents of a viewed item.' }] as const;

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
  name: 'Test 0.63.10 Browse',
  storage: true,
  devMode: true,
  code: `await host.fs.write('notes/hello.txt', 'hello');
await host.fs.write('notes/second.txt', 'second');
await host.fs.write('top.txt', 'top');
await host.storage.set('greeting', { hi: true });
await host.sql.query('CREATE TABLE IF NOT EXISTS pets (name TEXT)');
await host.sql.query('INSERT INTO pets (name) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM pets)', ['Miso']);
return 'READY';`,
};

const workerTest: MiniApp = {
  id: 'test-worker',
  name: 'Test 0.63.8 Worker',
  storage: false,
  devMode: true,
  code: `const w = host.worker('w.js');
const r = await new Promise((ok, no) => {
  w.onmessage = (e) => ok(e.data);
  w.onerror = (e) => no(new Error(e.message || 'worker failed'));
  w.postMessage(41);
});
w.terminate();
console.log(r);
if (r.sum !== 42) throw new Error('wrong answer');
if (r.fetch !== 'blocked' || r.socket !== 'blocked') throw new Error('network is open in the worker');
return 'WORKER OK';`,
  files: {
    'w.js': `const tried = async (f) => {
  try {
    await f();
    return 'open';
  } catch {
    return 'blocked';
  }
};
onmessage = async (e) => {
  postMessage({
    sum: e.data + 1,
    fetch: await tried(() => fetch('https://example.com', { mode: 'no-cors' })),
    socket: await tried(() => new Promise((ok, no) => {
      const s = new WebSocket('wss://echo.websocket.org');
      s.onopen = ok;
      s.onerror = no;
    })),
  });
};`,
  },
};

const spinTest: MiniApp = {
  id: 'test-spin',
  name: 'Test 0.63.8 Spin',
  storage: false,
  devMode: true,
  code: `host.worker('spin.js').onmessage = (e) => console.log('tick', e.data);`,
  files: {
    'spin.js': `let n = 0, last = Date.now();
for (;;) {
  if (Date.now() - last > 1000) {
    last = Date.now();
    postMessage(++n);
  }
}`,
  },
};

export const CHECKS: Check[] = [
  {
    area: 'Workers',
    vital: true,
    title: 'A worker runs without network',
    steps: ['Tap Run and wait for WORKER OK.'],
    pass: 'It returns WORKER OK.',
    app: workerTest,
    open: 'run',
    judge: (runs) => (runs.some((r) => r.output.startsWith('WORKER OK')) ? 'pass' : undefined),
  },
  {
    area: 'Workers',
    title: 'Stop ends a busy worker',
    steps: ['Tap Run, open the console and watch the ticks.', 'Scroll the console, then tap Stop and wait 5 seconds.'],
    pass: 'The screen stays responsive and no ticks arrive after Stop.',
    app: spinTest,
    open: 'run',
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
    title: 'Browse, download, copy and delete',
    steps: [
      'Tap Open data. Open notes and tap Download folder. Save the ZIP to Files.',
      'Go back to the app data list. Tap Select files, select notes, then tap Download 2 files. Save the ZIP to Files.',
      'Open notes, then hello.txt. Tap Copy contents. Paste into Notes and confirm hello.',
      'Go back to the app data list and open greeting and pets.',
      'Delete top.txt, then leave and open the data again.',
    ],
    pass: 'Both ZIPs contain hello and second, the clipboard contains hello, the key and row are shown, and top.txt stays deleted.',
    app: browseTest,
    open: 'data',
  },
];
