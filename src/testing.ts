/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.27';

export const NEWS = [{ icon: 'checklist', title: 'Error jump check', body: 'A one-tap test for opening the right file from a run error.' }] as const;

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

export const CHECKS: Check[] = [
  {
    area: 'Editor',
    title: 'Error jump opens its file',
    app: {
      id: 'test-05527-jump',
      name: 'Test 0.55.27 jump',
      kind: 'script',
      storage: false,
      code: "require('./lib.js');",
      files: { 'lib.js': "throw new Error('jump here');" },
    },
    open: 'edit',
    steps: ['Open the Code tab (main.js).', 'Tap Run.', 'In the console, tap the “jump here” error.'],
    pass: 'The editor returns showing lib.js, not main.js, with the throw line highlighted.',
  },
];
