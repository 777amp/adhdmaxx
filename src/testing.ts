/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.34.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

const release = (version: string) => ({
  file: `counter-${version}.json`,
  text: JSON.stringify({ manifest: 1, id: 'test-counter-0.34.0', name: 'Test 0.34.0 counter', version, code:
    `const n = ((await host.storage.get('n')) ?? 0) + 1;\nawait host.storage.set('n', n);\nreturn 'v${version[0]} run ' + n;` }),
});
const hold = 'In the launcher, hold "Test 0.34.0 counter"';

export const CHECKS: Check[] = [
  {
    title: 'Update keeps data',
    steps: ['Tap both Save buttons, each time choose Save to Files.', 'In the launcher tap +, Import file, pick counter-1.0.0.json, tap Install.', 'Tap the gear, turn on Allow storage, go back, tap Run.', 'In the launcher tap +, Import file, pick counter-2.0.0.json, tap Update.', 'Run it from the editor.'],
    pass: 'First run shows "v1 run 1". The prompt shows 1.0.0 → 2.0.0 and keeps storage. After updating: "v2 run 2", and only one counter.',
    saves: [release('1.0.0'), release('2.0.0')],
  },
  {
    title: 'Roll back',
    steps: [`${hold}, choose Roll back to 1.0.0.`, 'Tap it.'],
    pass: '"v1 run 3".',
    open: 'home',
  },
  {
    title: 'Deactivate',
    steps: [`${hold}, choose Deactivate, then tap it.`, 'Go back, hold it, choose Activate, tap it.'],
    pass: 'Dimmed with a pause icon and "Deactivated" when opened; after Activate it shows "v1 run 4".',
    open: 'home',
  },
  {
    title: 'Uninstall',
    steps: [`${hold}, choose Uninstall, confirm.`, 'Import counter-1.0.0.json again, turn on Allow storage, Run.'],
    pass: '"v1 run 1": the old data is gone.',
    open: 'home',
  },
];
