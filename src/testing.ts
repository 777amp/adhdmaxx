/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.37.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

const PAGE = `await host.ui.render({ type: 'column', padding: 16, gap: 12, children: [{ type: 'text', value: 'My own app', style: 'title' }] });`;

export const CHECKS: Check[] = [
  {
    title: 'Full screen',
    steps: ['Tap Run.', 'Tap once with two fingers. Tap with two fingers again.', 'Tap with two fingers, then the X.'],
    pass: 'No bar or console, only "My own app" below the clock. Two fingers show and hide the bar; X leaves.',
    open: 'run',
    app: app('full', 'Test 0.37.0 full', PAGE),
  },
  {
    title: 'Top bar and development',
    steps: ['Tap Open editor, tap the gear, turn on Top bar.', 'In the launcher, run "Test 0.37.0 bar".', 'In its settings turn on Development mode and run it from the launcher.'],
    pass: 'First only a title and back button. Then Stop, settings and Inspect UI appear.',
    open: 'edit',
    app: app('bar', 'Test 0.37.0 bar', PAGE),
  },
  {
    title: 'Freeze escape',
    steps: ['Tap Run and wait about 10 seconds. Try a two-finger tap while it is frozen.'],
    pass: 'The bar appears with a way out, at the latest when it says the app is not responding.',
    open: 'run',
    app: app('freeze', 'Test 0.37.0 freeze', PAGE + `\nsetTimeout(() => { while (true) {} }, 3000);`),
  },
];
