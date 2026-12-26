/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.30.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'File explorer',
    steps: ['Tap Open editor, then the main.js row.', 'Open lib, math.js. Open the list again and hold math.js.', 'Duplicate it, then hold the copy and rename it to util/extra.js.'],
    pass: 'Folders show in the list, and the copy moves into util.',
    open: 'edit',
    expect: '5',
    app: app('files', 'Test 0.30.0 files', `return require('./lib/math').add(2, 3);`, { files: { 'lib/math.js': 'exports.add = (a, b) => a + b;' } }),
  },
  {
    title: 'Jump to error',
    steps: ['Tap Run.', 'Tap the underlined red error.', 'Go back, tap Filter and choose Errors only.'],
    pass: 'The editor opens lib/boom.js with line 3 marked, and only the error stays in the console.',
    open: 'run',
    app: app('jump', 'Test 0.30.0 jump', `console.log('starting');
require('./lib/boom');`, { files: { 'lib/boom.js': '// The next error is on line 3\nconst nothing = null;\nnothing.value;' } }),
  },
];
