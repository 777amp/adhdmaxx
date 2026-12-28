/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.53.0';

export const NEWS = [{ icon: 'square.grid.3x3', title: 'Drag to arrange', body: 'Tap Edit, drag apps where you want them, then Done.' }] as const;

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
    title: 'Drag to arrange',
    open: 'home',
    steps: ['Tap Open launcher, then Edit.', 'Drag the app ending in Three in front of the one ending in One, then tap Done.', 'Close and reopen ADHDMaxx.'],
    pass: 'The new order stays. Dragging feels right: tell me if it does not.',
    apps: [app('drag-1', 'One'), app('drag-2', 'Two'), app('drag-3', 'Three')].map((a) => ({ ...a, name: `Test 0.53.0 ${a.name}` })),
    workspace: { id: 'test-drag', name: 'Test 0.53.0 Drag', apps: ['test-drag-1', 'test-drag-2', 'test-drag-3'], layout: 'grid' },
  },
];
