/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.31.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; expect?: string };

const tiles = ['Alpha', 'Bravo', 'Charlie'].map((name) => app(`tile-${name.toLowerCase()}`, `Test 0.31.0 ${name}`, `console.log('${name}');`));

export const CHECKS: Check[] = [
  {
    title: 'Editor settings',
    steps: ['Tap Open settings. Under Editor, set Text size to Large, Indent to 4 spaces and turn Line numbers off.', 'Return here and run Folder copy below. In its editor, tap the indent button.'],
    pass: 'The text is large, there are no numbers, and the line moves 4 spaces.',
    open: 'settings',
  },
  {
    title: 'Folder copy',
    steps: ['Tap Open editor.', 'Open Files, hold lib/, choose Duplicate folder.'],
    pass: 'lib copy/ holds math.js.',
    open: 'edit',
    expect: '5',
    app: app('folder', 'Test 0.31.0 folder', `return require('./lib/math').add(2, 3);`, { files: { 'lib/math.js': 'exports.add = (a, b) => a + b;' } }),
  },
  {
    title: 'Workspaces',
    steps: ['Tap Open launcher.', 'Tap Reorder, move Charlie to the top, tap Done.', 'Hold Alpha and choose Wide tile.', 'Tap Workspace, switch to Home, then back to Test 0.31.0.', 'Tap Workspace, Workspace settings, change Color and Layout.'],
    pass: 'Only the three test apps show in the test workspace, and order, wide tile and color stay after switching.',
    open: 'home',
    apps: tiles,
    workspace: { id: 'test-workspace', name: 'Test 0.31.0', apps: tiles.map((t) => t.id), layout: 'dashboard' },
  },
];
