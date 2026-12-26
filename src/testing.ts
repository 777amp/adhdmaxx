/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
import type { Workspace } from './workspaces';

export const RELEASE = '0.41.6';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean; hosts?: string[] };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = {
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home';
  app?: ReturnType<typeof app>;
  apps?: ReturnType<typeof app>[];
  workspace?: Workspace;
  saves?: { file: string; text: string }[];
  expect?: string;
};

export const CHECKS: Check[] = [
  {
    title: 'Folder and tag with one name',
    steps: ['Tap Open app list.', 'Choose the group #x0415.'],
    pass: 'It is listed once and shows both “Test 0.41.5” apps.',
    open: 'home',
    apps: [app('group-folder', 'Test 0.41.5 folder', 'return 1;'), app('group-tag', 'Test 0.41.5 tag', 'return 2;')].map((a, i) => ({ ...a, ...(i ? { tags: ['x0415'] } : { folder: '#x0415' }) })),
  },
  {
    title: 'Row and tall image',
    steps: ['Tap Open app.'],
    pass: 'The word is vertically centered beside the square, and nothing runs off the screen.',
    open: 'run',
    app: app(
      'row-image',
      'Test 0.41.4 layout',
      "await host.ui.render({ type: 'row', children: [{ type: 'text', value: 'Tall' }, { type: 'image', height: 600, src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' }] });",
    ),
  },
  {
    title: 'Console takes any value',
    steps: ['Tap Open app.'],
    pass: 'The page shows “still running”.',
    open: 'run',
    app: app('console', 'Test 0.41.3 console', "const a = {}; a.self = a; console.log(a, 1n); document.body.textContent = 'still running'; return 'still running';"),
    expect: 'still running',
  },
  {
    title: 'Undo across TypeScript',
    steps: ['Tap Open editor.', 'Tap Code and type a letter.', 'Tap Settings and turn TypeScript on.', 'Tap Code, then Undo.'],
    pass: 'The letter is removed.',
    open: 'edit',
    app: app('undo', 'Test 0.41.3 undo', "return 'ok';"),
  },
  {
    title: 'WASM name',
    steps: ['Tap Open editor.', 'Tap Files, then 2024.wasm, then Add to main.', 'Tap Run.'],
    pass: 'The code starts with “const wasm_2024_wasm” and runs without an error.',
    open: 'edit',
    app: app('wasm-name', 'Test 0.41.2 wasm', "return 'ok';", { files: { '2024.wasm': 'AGFzbQEAAAA=' } }),
  },
  {
    title: 'Quick workspace switches',
    steps: ['Tap Open app list.', 'Open the workspace menu, then its settings.', 'Turn both “Test 0.41.2” switches on quickly.', 'Go back, then open settings again.'],
    pass: 'Both switches are still on.',
    open: 'home',
    apps: [app('quick-a', 'Test 0.41.2 A', "return 'A';"), app('quick-b', 'Test 0.41.2 B', "return 'B';")],
    workspace: { id: 'test-quick', name: 'Test 0.41.2', apps: [], layout: 'list' },
  },
  {
    title: 'Redirects',
    steps: ['Tap Open app.', 'Wait for two lines.'],
    pass: 'It shows “allowed 200” and “blocked: Host not allowed: example.com…”.',
    open: 'run',
    app: app(
      'redirect',
      'Test 0.41.2 redirect',
      "const go = async (u) => { try { return 'allowed ' + (await host.fetch(u)).status; } catch (e) { return 'blocked: ' + e.message; } };\nconst p = document.body.appendChild(document.createElement('pre'));\np.style.whiteSpace = 'pre-wrap';\np.textContent = await go('https://httpbin.org/redirect-to?url=%2Fget') + '\\n' + await go('https://httpbin.org/redirect-to?url=https%3A%2F%2Fexample.com');",
      { hosts: ['httpbin.org'] },
    ),
  },
  {
    title: 'Editor tabs',
    steps: ['Tap Open editor.', 'Tap Files, then lib/hello.js.', 'Tap Settings.'],
    pass: 'It opens on Settings; Files shows the whole tree; tapping a file opens it under Code.',
    open: 'edit',
    app: app('tabs', 'Test 0.41.0 tabs', "document.body.textContent = require('./lib/hello');", { files: { 'lib/hello.js': "module.exports = 'Hello';" } }),
  },
];
