/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { exampleZip } from './examples.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.22';

export const NEWS = [{ icon: 'circle.lefthalf.filled', title: 'Readable pages', body: 'Web pages now draw their own background, so text stays visible in light and dark.' }] as const;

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
    area: 'UI and events',
    title: 'React theme',
    saves: [{ file: 'example-react.zip', text: exampleZip('example-react.zip') }],
    steps: ['Open Example React (already imported).', 'Read the Count and Theme lines.', 'Without leaving it, switch light or dark in Control Center.'],
    pass: 'Count and Theme are readable, and Theme changes with the switch.',
    open: 'home',
  },
];
