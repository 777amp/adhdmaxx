/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.33.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; save?: { file: string; text: string }; expect?: string };

const HASH = '16ba942cc0730b9c1416eb532c015b5d26bf8419618e315abe2544b87ae63a16';
const pack = (name: string, code: string) => JSON.stringify({ manifest: 1, name, version: '1.0.0', code, integrity: { 'main.js': HASH } });
const install = (file: string) => ['Tap Save test file, then Save to Files.', `Go to the launcher, tap +, Import file, pick ${file}.`];

export const CHECKS: Check[] = [
  {
    title: 'Install a verified package',
    steps: [...install('good-0.33.0.json'), 'Read the prompt, tap Cancel. Import it again and tap Install.'],
    pass: 'The prompt shows Version 1.0.0 and "Checksums verified". Cancel adds nothing; Install adds the app.',
    save: { file: 'good-0.33.0.json', text: pack('Test 0.33.0 good', `console.log('ok');`) },
  },
  {
    title: 'Damaged package',
    steps: install('damaged-0.33.0.json'),
    pass: '"Integrity check failed: main.js changed". No app is added.',
    save: { file: 'damaged-0.33.0.json', text: pack('Test 0.33.0 damaged', `console.log('changed');`) },
  },
  {
    title: 'Broken code',
    steps: install('broken-0.33.0.json'),
    pass: '"Cannot install: main.js has an error". No app is added.',
    save: { file: 'broken-0.33.0.json', text: JSON.stringify({ manifest: 1, name: 'Test 0.33.0 broken', code: 'const x = (' }) },
  },
  {
    title: 'Export and reinstall',
    steps: ['Tap Open editor, then go back.', 'In the launcher, hold "Test 0.33.0 export", Export .zip, Save to Files.', 'Tap +, Import file, pick the zip, tap Install.'],
    pass: '"Checksums verified", 2 files, and a second copy is installed.',
    open: 'edit',
    app: app('export', 'Test 0.33.0 export', `return require('./lib/math').add(2, 3);`, { files: { 'lib/math.js': 'exports.add = (a, b) => a + b;' } }),
  },
];
