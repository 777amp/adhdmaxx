/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.35.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

const MODULES = `const ui = require('sdk/ui');
const { plural, bytes } = require('sdk/format');
const log = require('sdk/store').collection('taps');
await host.ui.mount({ n: (await log.all()).length }, (s, set) => ui.column(
  ui.stat('Saved', plural(s.n, 'tap')),
  ui.caption(bytes(1500)),
  ui.button('Tap', async () => set({ n: (await log.add({})).length }), { style: 'filled' }),
));`;

export const CHECKS: Check[] = [
  {
    title: 'To-do template',
    steps: ['Tap Open launcher, then +, From template, To-do list.', 'Tap Run. Add "Milk" and "Eggs", turn Milk on.', 'Force-quit Expo Go, reopen and run it again.', 'Tap Edit beside Eggs, Delete.'],
    pass: 'Tasks and the Milk switch survive the restart. The count reads "1 task left", then "0 tasks left".',
    open: 'home',
  },
  {
    title: 'Notes and converter',
    steps: ['+, From template, Notes, Run. New note, type a line, go back.', '+, From template, Converter, Run.'],
    pass: 'The note lists its first line and "just now". The converter shows 6.21 for 10 km.',
    open: 'home',
  },
  {
    title: 'SDK modules',
    steps: ['Tap Run.', 'Tap the Tap button 3 times quickly, leave and run again.'],
    pass: '"3 taps" both times, and "1.5 KB".',
    open: 'run',
    app: { ...app('modules', 'Test 0.35.0 modules', MODULES), storage: true },
  },
];
