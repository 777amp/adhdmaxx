/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { zipApp } from './pack.ts';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.2';

export const NEWS = [{ icon: 'archivebox', title: 'Much larger apps and scripts', body: 'ZIP 10 MB, 25 MB unpacked, 1000 files, 5 MB scripts and 30 MB of npm packages.' }] as const;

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
  const names = Array.from({ length: 150 }, (_, i) => `data/${i}.json`);
  const code = `const all = [\n${names.map((n) => `  require('./${n}'),`).join('\n')}\n];\nconsole.log(all.length + ' files loaded');\n`;
  return zipApp({ name: 'Test 0.63.2 Big app', code, files: Object.fromEntries(names.map((n, i) => [n, JSON.stringify(noise(40_000, i))])) });
};

export const CHECKS: Check[] = [
  {
    area: 'Limits',
    vital: true,
    title: 'Import a 6 MB app with 150 data files',
    steps: ['Tap Save limits-app.zip and wait, then choose Save to Files.', 'On Home, import that ZIP and install it.', 'Run Test 0.63.2 Big app.'],
    pass: 'It installs and logs 150 files loaded. Note any step that takes more than 5 seconds.',
    saves: [
      {
        file: 'limits-app.zip',
        get text() {
          return bigZip();
        },
      },
    ],
  },
  {
    after: 'Only worth running if the test above passed.',
    area: 'Limits',
    title: 'The big app survives a restart and export',
    steps: ['Force-quit and reopen ADHDMaxx.', 'Export Test 0.63.2 Big app from Home, save it to Files and import it again.'],
    pass: 'Home opens normally and the exported ZIP installs. Note any new lag.',
  },
  {
    area: 'Limits',
    title: 'Import and edit a 1 MB script',
    steps: ['Tap Save limits-script.js, then choose Save to Files.', 'On Home, import it and run it.', 'Open it in the editor and type a few characters on line 1.'],
    pass: 'It logs 1000000. Note how much typing lags, if at all.',
    saves: [
      {
        file: 'limits-script.js',
        get text() {
          return `\nconst data = '${noise(1_000_000, 7)}';\nconsole.log(data.length);\n`;
        },
      },
    ],
  },
];
