/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.41.2';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean; hosts?: string[] };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

export const CHECKS: Check[] = [
  { title: 'WASM name', steps: ['Tap Open editor.', 'Tap Files, then 2024.wasm, then Add to main.', 'Tap Run.'], pass: 'The code starts with “const wasm_2024_wasm” and runs without an error.', open: 'edit',
    app: app('wasm-name', 'Test 0.41.2 wasm', "return 'ok';", { files: { '2024.wasm': 'AGFzbQEAAAA=' } }) },
  { title: 'Quick workspace switches', steps: ['Tap Open app list.', 'Open the workspace menu, then its settings.', 'Turn both “Test 0.41.2” switches on quickly.', 'Go back, then open settings again.'], pass: 'Both switches are still on.', open: 'home',
    apps: [app('quick-a', 'Test 0.41.2 A', "return 'A';"), app('quick-b', 'Test 0.41.2 B', "return 'B';")], workspace: { id: 'test-quick', name: 'Test 0.41.2', apps: [], layout: 'list' } },
  { title: 'Redirects', steps: ['Tap Open app.', 'Wait for two lines.'], pass: 'It shows “allowed 200” and “blocked: Host not allowed: example.com…”.', open: 'run',
    app: app('redirect', 'Test 0.41.2 redirect', "const go = async (u) => { try { return 'allowed ' + (await host.fetch(u)).status; } catch (e) { return 'blocked: ' + e.message; } };\nconst p = document.body.appendChild(document.createElement('pre'));\np.style.whiteSpace = 'pre-wrap';\np.textContent = await go('https://httpbin.org/redirect-to?url=%2Fget') + '\\n' + await go('https://httpbin.org/redirect-to?url=https%3A%2F%2Fexample.com');", { hosts: ['httpbin.org'] }) },
  { title: 'Editor tabs', steps: ['Tap Open editor.', 'Tap Files, then lib/hello.js.', 'Tap Settings.'], pass: 'It opens on Settings; Files shows the whole tree; tapping a file opens it under Code.', open: 'edit',
    app: app('tabs', 'Test 0.41.0 tabs', "document.body.textContent = require('./lib/hello');", { files: { 'lib/hello.js': "module.exports = 'Hello';" } }) },
];
