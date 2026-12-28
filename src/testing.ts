/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { zipApp } from './pack.ts';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.12';

export const NEWS = [{ icon: 'doc.badge.plus', title: 'Bigger files and apps', body: 'Apps can build and read files past 10 MB in pieces. Packages can be 20 MB zipped, 50 MB unpacked.' }] as const;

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

const largeFileTest: MiniApp = {
  id: 'test-large-file',
  name: 'Test 0.63.12 Large file',
  storage: true,
  devMode: true,
  code: `const piece = 'x'.repeat(4000000);
await host.fs.write('big.txt', 'start');
for (let i = 0; i < 3; i++) await host.fs.append('big.txt', piece);
await host.fs.append('big.txt', 'end');
const size = await host.fs.size('big.txt');
const tail = await host.fs.read('big.txt', { offset: size - 4, length: 4 });
if (size !== 12000008 || tail !== 'xend') throw new Error(size + ' ' + tail);
return 'LARGE OK';`,
};

/** Made only when saved. Pseudo-random text, so the ZIP stays large. */
const noise = (length: number, seed: number) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-';
  let out = '',
    n = seed + 1;
  for (let i = 0; i < length; i++) {
    n = (n * 48271) % 2147483647;
    out += chars[n >>> 25];
  }
  return out;
};
const bigZip = () => {
  const names = Array.from({ length: 300 }, (_, i) => `data/${i}.json`);
  const code = `const all = [\n${names.map((n) => `  require('./${n}'),`).join('\n')}\n];\nconsole.log(all.length + ' files loaded');\nreturn 'BIG OK';\n`;
  const files: Record<string, string> = Object.fromEntries(names.map((n, i) => [n, JSON.stringify(noise(50_000, i))]));
  // Compresses to almost nothing: takes the unpacked size past the old 25 MB.
  for (const i of [1, 2]) files[`pad${i}.txt`] = 'a'.repeat(6_000_000);
  return zipApp({ name: 'Test 0.63.12 Big app', code, files });
};

export const CHECKS: Check[] = [
  {
    area: 'Large files',
    vital: true,
    title: 'Build and read a 12 MB file',
    steps: ['Tap Run and wait for LARGE OK.'],
    pass: 'It returns LARGE OK.',
    app: largeFileTest,
    open: 'run',
    judge: (runs) => (runs.some((r) => r.output.startsWith('LARGE OK')) ? 'pass' : undefined),
  },
  {
    area: 'Large files',
    after: 'Uses the file the check above made.',
    title: 'Open and download it',
    steps: ['Tap Open data, then big.txt.', 'Tap Download and save it to Files.'],
    pass: 'The preview starts with “startxxx” and the saved file is about 12 MB.',
    app: largeFileTest,
    open: 'data',
  },
  {
    area: 'Limits',
    vital: true,
    title: 'Import a 27 MB app',
    steps: ['Tap Save big-app.zip and wait, then choose Save to Files.', 'On Home, import that ZIP and install it.', 'Run Test 0.63.12 Big app.'],
    pass: 'It installs, logs 300 files loaded and returns BIG OK.',
    saves: [
      {
        file: 'big-app.zip',
        get text() {
          return bigZip();
        },
      },
    ],
  },
  {
    area: 'Limits',
    after: 'Only worth running if the test above passed.',
    title: 'The big app survives a restart and export',
    steps: ['Force-quit and reopen ADHDMaxx.', 'Export Test 0.63.12 Big app from Home, save it to Files and import it again.'],
    pass: 'Home opens normally and the exported ZIP installs.',
  },
];
