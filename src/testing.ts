/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.53.1';

export const NEWS = [{ icon: 'square.grid.3x3', title: 'Edit mode fixed', body: 'Apps and the workspace name are no longer hidden under the top bar.' }] as const;

const app = (id: string, name: string) => ({ id: `test-${id}`, name, code: "return 'ok';", storage: false });

export type Check = {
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
    title: 'Edit mode below the top bar',
    open: 'home',
    steps: ['Tap Open launcher, then Edit.', 'Look at the top of the screen.', 'Drag the app ending in Three in front of the one ending in One, then tap Done.'],
    pass: 'The workspace name, hint text and every icon are fully visible below the top bar, and the app lands where you drop it.',
    apps: [app('drag-1', 'One'), app('drag-2', 'Two'), app('drag-3', 'Three')].map((a) => ({ ...a, name: `Test 0.53.1 ${a.name}` })),
    workspace: { id: 'test-drag', name: 'Test 0.53.1 Drag', apps: ['test-drag-1', 'test-drag-2', 'test-drag-3'], layout: 'grid' },
  },
];
