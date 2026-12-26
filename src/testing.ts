/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.41.1';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean; hosts?: string[] };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

export const CHECKS: Check[] = [
  { title: 'Oversize call fails', steps: ['Tap Open app.'], pass: 'The page shows “Message is too large (limit 100 KB)”.', open: 'run',
    app: app('oversize', 'Test 0.41.1 oversize', "try { await host.storage.set('k', 'x'.repeat(100001)); return 'sent'; } catch (e) { document.body.textContent = e.message; return e.message; }"), expect: 'Message is too large (limit 100 KB)' },
  { title: 'Redirects', steps: ['Tap Open app.', 'Wait for two lines.'], pass: 'It shows “allowed 200” and “blocked: Host not allowed: example.com…”.', open: 'run',
    app: app('redirect', 'Test 0.41.1 redirect', "const go = async (u) => { try { return 'allowed ' + (await host.fetch(u)).status; } catch (e) { return 'blocked: ' + e.message; } };\nconst p = document.body.appendChild(document.createElement('pre'));\np.style.whiteSpace = 'pre-wrap';\np.textContent = await go('https://httpbin.org/redirect-to?url=%2Fget') + '\\n' + await go('https://httpbin.org/redirect-to?url=https%3A%2F%2Fexample.com');", { hosts: ['httpbin.org'] }) },
  { title: 'Editor tabs', steps: ['Tap Open editor.', 'Tap Files, then lib/hello.js.', 'Tap Settings.'], pass: 'It opens on Settings; Files shows the whole tree; tapping a file opens it under Code.', open: 'edit',
    app: app('tabs', 'Test 0.41.0 tabs', "document.body.textContent = require('./lib/hello');", { files: { 'lib/hello.js': "module.exports = 'Hello';" } }) },
];
