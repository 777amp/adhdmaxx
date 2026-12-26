/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.36.1';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'Your own template',
    steps: ['Tap Open launcher.', 'Hold "Test 0.36.0 template", choose Use as template.', 'Tap +, From template, pick it.', 'Change the text in the new copy and Run it, then run the original.'],
    pass: 'The new app has the same name and its own code; the original still logs "original".',
    open: 'home',
    apps: [app('template', 'Test 0.36.0 template', `console.log('original');`)],
  },
  {
    title: 'Task names show',
    steps: ['Tap Open launcher. Import to-do-list.json from the example apps with +, Import file.', 'Tap the gear, allow storage, Run, add "Milk".'],
    pass: '"Milk" is readable beside its switch.',
    open: 'home',
  },
  {
    title: 'Row alignment',
    steps: ['Tap Open settings.'],
    pass: 'Text and switches sit vertically centered in every row.',
    open: 'settings',
  },
];
