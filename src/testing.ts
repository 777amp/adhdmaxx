/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.41.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

export const CHECKS: Check[] = [
  { title: 'Editor tabs', steps: ['Tap Open editor.', 'Tap Files, then lib/hello.js.', 'Tap Settings.'], pass: 'It opens on Settings; Files shows the whole tree; tapping a file opens it under Code.', open: 'edit',
    app: app('tabs', 'Test 0.41.0 tabs', "document.body.textContent = require('./lib/hello');", { files: { 'lib/hello.js': "module.exports = 'Hello';" } }) },
];
