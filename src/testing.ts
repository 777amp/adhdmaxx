/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.47.0';

export const NEWS = [
  { icon: 'text.bubble', title: 'Test hints', body: 'The current step floats over the screen you are testing.' },
  { icon: 'curlybraces', title: 'Autocomplete', body: 'Type host. in the editor and tap a suggestion.' },
  { icon: 'paintpalette', title: 'Matching mini-apps', body: 'HTML mini-apps use the same dark colours as the app.' },
] as const;

const UPDATE = { manifest: 1, id: 'test.update.0460', name: 'Test 0.46.0 update' };

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean; hosts?: string[] };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = {
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string }[];
  expect?: string;
};

export const CHECKS: Check[] = [
  {
    title: 'Test hints',
    open: 'edit',
    steps: [
      'Tap Open editor.',
      'Drag this card by its title to the top, then back down.',
      'Tap ‹ and ›, then minimize and expand the card.',
      'Open the gear sheet or Files: the card stays on top. Go back.',
      'Close the card with ✕.',
    ],
    pass: 'The card never blocks a tap outside itself and is hidden on the Testing screen.',
    app: app('hint-0470', 'Test 0.47.0 hints', "return 'ok';"),
  },
  {
    title: 'Autocomplete',
    open: 'edit',
    steps: ['Tap Open editor, then Code.', 'Tap at the end of the empty last line and type host. (with the dot).', 'Tap storage, then get.', 'Tap Undo twice.'],
    pass: 'The line reads host.storage.get( with the cursor at the end; Undo removes the suggestions.',
    app: app('complete-0470', 'Test 0.47.0 complete', '// type below\n'),
  },
  {
    title: 'HTML colours',
    open: 'run',
    steps: ['Set Settings, Theme to Dark, then return to Testing.', 'Tap Run. Compare background, text, link and checkbox.', 'Set Theme back.'],
    pass: 'Warm charcoal background, orange link and checkbox. In Light: white and blue.',
    app: app(
      'html-0470',
      'Test 0.47.0 HTML',
      "document.body.innerHTML = '<p>Primary text</p><p><a href=\\'#\\'>A link</a></p><label><input type=\\'checkbox\\' checked> Checkbox</label>'; document.body.style.background = 'var(--host-bg)';",
    ),
  },
  {
    title: 'Update and roll back',
    open: 'home',
    steps: [
      'Tap Save test-0.46.0-v2.json, then Save to Files and save it.',
      'Tap Open launcher, tap +, Import file, and pick that file.',
      'Check the sheet shows 1.0.0 → 2.0.0, Newer version, the release note and kept permissions: storage. Tap Update, then Open.',
      'Go back, hold “Test 0.46.0 update”, tap Roll back and confirm.',
      'Import the file again and tap Cancel.',
    ],
    pass: 'One copy exists throughout. Rollback asks first, and Cancel changes nothing.',
    app: { id: 'test-update-0460', packageId: UPDATE.id, name: UPDATE.name, code: "return 'one';", version: '1.0.0', storage: true },
    saves: [{ file: 'test-0.46.0-v2.json', text: JSON.stringify({ ...UPDATE, version: '2.0.0', changelog: 'Returns two instead of one.', code: "return 'two';" }) }],
  },
  {
    title: 'Console',
    open: 'run',
    steps: [
      'Tap Run. The console shows three messages.',
      'Tap Errors, then All, then search “second”. Copy, then Clear: the empty state appears.',
      'Tap Restart in the console, then tap the underlined error: the editor opens at its line.',
      'Go back, close the console with ✕ and reopen it with the terminal button.',
    ],
    pass: 'Filters and search work, the console stays visible while typing, and nothing sits under the home indicator.',
    app: app('console-0460', 'Test 0.46.0 console', "console.log('first');\nconsole.warn('second');\nthrow new Error('third');", { devMode: true }),
  },
  {
    title: 'Save status and reference search',
    open: 'edit',
    steps: ['Tap Open editor, then Code. Type a letter: the file row shows Saved. Undo it.', 'Tap the file row: Files opens.', 'Tap the book button and search “fetch”. Clear the search and go back.'],
    pass: 'Edits persist after leaving, and the reference lists only matching calls.',
    app: app('editor-0460', 'Test 0.46.0 editor', "return 'ok';"),
  },
  {
    title: 'Settings screens',
    open: 'settings',
    steps: [
      'Tap Open settings. Check the large title, icon rows, separators and chevrons.',
      'Change Theme, Text size and Indent, and toggle both editor switches. Set them back.',
      'Open Permissions, SDK reference and What to test, going back each time.',
      'Set iOS text size to a large size and look again, then restore it.',
    ],
    pass: 'Every row works, footers say what each group affects, and nothing is clipped.',
  },
  {
    title: 'Confirm before revoking',
    open: 'permissions',
    steps: ['Tap Open permissions.', 'Under “Test 0.44.0 permissions” tap Revoke, then Cancel.', 'Tap Revoke all, then confirm.'],
    pass: 'Cancel keeps the permission. Confirming removes the app from the list.',
    app: { ...app('revoke-0440', 'Test 0.44.0 permissions', "return 'ok';"), storage: true, clipboard: true },
  },
  {
    title: 'App settings scope',
    open: 'edit',
    steps: ['Tap Open editor.', 'Read the footers under Organize, Display and Permissions, and toggle Top bar twice.'],
    pass: 'Settings work as before and each group states its scope.',
    app: app('scope-0440', 'Test 0.44.0 scope', "return 'ok';"),
  },
  {
    title: 'Folders, pins and switching',
    open: 'home',
    steps: [
      'Tap Open launcher. The Pinned app shows a small pin badge.',
      'Hold the folder, tap Rename, enter Kit and confirm. Hold Kit, tap Remove folder: both apps appear on their own.',
      'Tap the workspace name. Each workspace shows an app count; switch to Home, then back.',
      'Hold an app: every menu row has an icon and Uninstall is red. Close the menu.',
    ],
    pass: 'Renaming and removing a folder keeps both apps. Switching keeps each workspace’s layout.',
    apps: [
      { ...app('ws0430-pin', 'Test 0.43.0 Pinned', "return 'ok';"), pinned: true },
      { ...app('ws0430-a', 'Test 0.43.0 A', "return 'A';"), folder: 'Test 0.43.0' },
      { ...app('ws0430-b', 'Test 0.43.0 B', "return 'B';"), folder: 'Test 0.43.0' },
    ],
    workspace: { id: 'test-ws0430', name: 'Test 0.43.0 Folders', apps: ['test-ws0430-pin', 'test-ws0430-a', 'test-ws0430-b'], layout: 'grid' },
  },
  {
    title: 'Preview and icon size',
    open: 'home',
    steps: [
      'Tap Open launcher, then the sliders button, then Appearance and apps.',
      'Choose Large, then Small. The preview changes at once.',
      'Change shape, App names and background and watch the preview.',
      'Go back, force-quit and reopen ADHDMaxx.',
      'Add an empty workspace from the workspace menu, go back: it offers Add mini-app and Choose apps. Delete it from its settings.',
    ],
    pass: 'The launcher matches the preview and keeps the choices after reopening.',
    apps: [app('ws0430-preview', 'Test 0.43.0 Preview', "return 'ok';")],
    workspace: { id: 'test-ws0430p', name: 'Test 0.43.0 Preview', apps: ['test-ws0430-preview'], layout: 'grid' },
  },
  {
    title: 'Dark and light colours',
    open: 'run',
    steps: [
      'Before the first run: open Settings, Appearance, Theme, choose Dark, then return here.',
      'Tap Run. Look at the background, the card and the filled Continue button.',
      'Tap Exit app (or the back button), open Settings and the launcher, and look at rows, headers and icons.',
      'Set Theme to Light and repeat. Set Theme back to what you use.',
    ],
    pass: 'Dark is warm charcoal with an orange accent and dark text on the Continue button. Light is standard iOS white and blue. All text is readable.',
    app: app(
      'colours-0420',
      'Test 0.42.0 colours',
      "await host.ui.render({ type: 'column', padding: 16, gap: 12, children: [{ type: 'text', value: 'Primary text' }, { type: 'text', value: 'Secondary text', style: 'caption' }, { type: 'section', title: 'Card', children: [{ type: 'text', value: 'Inside a card' }] }, { type: 'button', title: 'Continue', onPress: () => {} }, { type: 'button', title: 'Delete', style: 'danger', onPress: () => {} }] });",
    ),
  },
  {
    title: 'Editor colours',
    open: 'edit',
    steps: ['Tap Open editor, then Code.', 'Check it in Dark, then in Light (Settings, Appearance, Theme).'],
    pass: 'Comment, string, number, keyword and function name are distinct and readable in both.',
    app: app('syntax-0420', 'Test 0.42.0 syntax', "// comment\nconst total = 42;\nfunction greet(name) {\n  return 'Hello ' + name;\n}\nreturn greet('you');"),
  },
  {
    title: 'Workspace redesign',
    open: 'home',
    steps: [
      'Tap Open launcher. Confirm the classic grid has four columns on a normal iPhone width.',
      'Tap the sliders button beside the workspace name. Select Compact grid, then Grouped list, and close the sheet.',
      'Check that the pinned item appears under Pinned and the Tools folder appears once. Tap the folder and run one app; return to the launcher.',
      'Open Edit workspace again. Move Notes down one position. Select Compact list, tap Done, and check that the new order is visible.',
      'Use the ellipsis beside an app to open its management menu. Close it, then search for Notes using the native search field.',
      'Clear search. Close and reopen ADHDMaxx. Verify the workspace, layout and order remain.',
      'In global Settings, switch light/dark and return to the launcher. Both appearances remain legible.',
    ],
    pass: 'Grid and list share the same apps; folders, launch, pinning, search and options work; layout and manual order persist in both appearances.',
    apps: [
      { ...app('ws0417-terminal', 'Test 0.41.7 Terminal', "document.body.textContent = 'Terminal ready';"), pinned: true, icon: 'curlybraces' },
      { ...app('ws0417-notes', 'Test 0.41.7 Notes', "document.body.textContent = 'Notes ready';"), icon: 'book.fill' },
      { ...app('ws0417-tools-a', 'Test 0.41.7 Calculator', "document.body.textContent = 'Calculator ready';"), folder: 'Tools', icon: 'plus' },
      { ...app('ws0417-tools-b', 'Test 0.41.7 Timer', "document.body.textContent = 'Timer ready';"), folder: 'Tools', icon: 'clock.fill' },
      { ...app('ws0417-image', 'Test 0.41.7 Studio', "document.body.textContent = 'Studio ready';"), icon: 'camera.fill' },
    ],
    workspace: {
      id: 'test-ws0417',
      name: 'Test 0.41.7 Workspace',
      apps: ['test-ws0417-terminal', 'test-ws0417-notes', 'test-ws0417-tools-a', 'test-ws0417-tools-b', 'test-ws0417-image'],
      layout: 'grid',
    },
  },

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
