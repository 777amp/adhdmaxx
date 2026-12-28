/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.25';

export const NEWS = [{ icon: 'wrench.and.screwdriver', title: 'Fixes', body: 'Permission, saved state, notification and editor fixes from the code review.' }] as const;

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
      id: 'test-05525-jump',
      name: 'Test 0.55.25 jump',
      kind: 'script',
      storage: false,
      code: "require('./lib.js');",
      files: { 'lib.js': "throw new Error('jump here');" },
    },
    open: 'edit',
    steps: ['Open the Code tab (main.js).', 'Tap Run.', 'In the console, tap the error’s file and line.'],
    pass: 'The editor returns showing lib.js with the throw line highlighted.',
  },
];
