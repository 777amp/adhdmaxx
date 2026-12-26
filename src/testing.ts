/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.23.0';

type Extra = { location?: boolean; clipboard?: boolean; files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'Web page files',
    steps: ['Tap Run.', 'Tap the button twice.'],
    pass: 'A teal button reading \'Tapped 2\', and \'Result: page ready\'.',
    open: 'run',
    app: app('page', 'Test 0.23.0 page', "return 'page ' + window.state;", { files: {
      'index.html': '<link rel="stylesheet" href="web/style.css"><button id="tap">Tap me</button><script src="web/app.js"></script>',
      'web/style.css': 'button { background: teal; color: white; border: 0; border-radius: 12px; }',
      'web/app.js': "let taps = 0;\nconst button = document.getElementById('tap');\nbutton.onclick = () => { button.textContent = 'Tapped ' + ++taps; };\nwindow.state = 'ready';",
    } }),
  },
  {
    title: 'Missing file',
    steps: ['Tap Run.'],
    pass: 'Red \'index.html: File not found: nope.js\'.',
    open: 'run',
    app: app('missing', 'Test 0.23.0 missing', '', { files: { 'index.html': '<script src="nope.js"></script>' } }),
  },
  {
    title: 'Revoke permissions',
    steps: ['Tap Open permissions.', 'Under Test 0.23.0 revoke, tap Revoke all.', 'Go back to Home and run Test 0.23.0 revoke.'],
    pass: 'The section disappears, then red \'Location permission not granted\'.',
    open: 'permissions',
    expect: 'Location permission not granted',
    app: app('revoke', 'Test 0.23.0 revoke', 'return await host.location();', { location: true, clipboard: true }),
  },
];
