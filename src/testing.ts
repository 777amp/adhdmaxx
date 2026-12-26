/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.38.0';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

const PAGE = `await host.ui.render({ type: 'column', padding: 16, gap: 12, children: [{ type: 'text', value: 'It runs', style: 'title' }] });`;
const inFolder = (id: string, name: string) => ({ ...app(id, name, PAGE), folder: 'Test 0.38.0' });
const space: Workspace = { id: 'test-space', name: 'Test 0.38.0', apps: ['test-one', 'test-two', 'test-three'], layout: 'grid' };
const apps = [inFolder('one', 'Test 0.38.0 A'), inFolder('two', 'Test 0.38.0 B'), app('three', 'Test 0.38.0 C', PAGE)];

export const CHECKS: Check[] = [
  {
    title: 'Icons and folders',
    steps: ['Tap Open launcher.', 'Tap the folder, then tap an app. Go back.', 'Hold "Test 0.38.0 C", tap Move to folder, pick Test 0.38.0.'],
    pass: 'Squircle icons with names; the folder opens as a popup, runs apps and then holds three.',
    open: 'home', apps, workspace: space,
  },
  {
    title: 'Dropdown and customizing',
    steps: ['Tap Open launcher, then the workspace name.', 'Tap Small icons, Widgets, List, Icons.', 'Tap Customize; change shape, names and workspace color.', 'Back, hold an icon, tap Icon and color, change both.'],
    pass: 'The dropdown opens under the title and every change shows at once and survives reopening.',
    open: 'home', apps, workspace: space,
  },
  {
    title: 'Menus that open something',
    steps: ['Tap Open launcher, tap +, tap Import file, then cancel.', 'Tap the workspace name, tap New workspace, then cancel.'],
    pass: 'The file picker and the name prompt each appear after the popup closes.',
    open: 'home', apps, workspace: space,
  },
];
