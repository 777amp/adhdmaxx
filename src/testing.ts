/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.32.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; save?: { file: string; text: string }; expect?: string };

const tiles = ['Alpha', 'Bravo'].map((name) => app(`tile-${name.toLowerCase()}`, `Test 0.32.0 ${name}`, `console.log('${name}');`));
const pack = (name: string, extra: object) => JSON.stringify({ manifest: 1, name, code: `console.log('ok');`, ...extra });

export const CHECKS: Check[] = [
  {
    title: 'Workspace export and import',
    steps: ['Tap Open launcher.', 'Hold Bravo and choose Wide tile.', 'Tap Workspace, Workspace settings, Export workspace, Save to Files.', 'Force-quit Expo Go, reopen the project.', 'Tap Workspace, Import workspace, pick the saved file.'],
    pass: 'The workspace and wide tile survive the restart. Import opens "Test 0.32.0 2" with the same two apps and wide tile.',
    open: 'home',
    apps: tiles,
    workspace: { id: 'test-workspace', name: 'Test 0.32.0', apps: tiles.map((t) => t.id), layout: 'dashboard' },
  },
  {
    title: 'Package too new',
    steps: ['Tap Save test file, then Save to Files.', 'Go to the launcher, tap +, Import file, pick future-0.32.0.json.'],
    pass: '"Import failed: Needs host API 99". No app is added.',
    save: { file: 'future-0.32.0.json', text: pack('Test 0.32.0 future', { sdk: 99 }) },
  },
  {
    title: 'Package version',
    steps: ['Tap Save test file, then Save to Files.', 'Go to the launcher, tap +, Import file, pick version-0.32.0.json.', 'Tap the gear.'],
    pass: 'Package shows version 2.1.0 and Needs host API 1.',
    save: { file: 'version-0.32.0.json', text: pack('Test 0.32.0 version', { version: '2.1.0', sdk: 1 }) },
  },
];
