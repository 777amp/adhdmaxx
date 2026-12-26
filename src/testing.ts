/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.40.1';

import type { Workspace } from './workspaces';

type Extra = { files?: Record<string, string>; devMode?: boolean; topBar?: boolean };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home'; app?: ReturnType<typeof app>; apps?: ReturnType<typeof app>[]; workspace?: Workspace; saves?: { file: string; text: string }[]; expect?: string };

const SDK = `await host.launcher.set({ background: 'indigo', layout: 'grid', icon: '🚀' });
await host.launcher.app('Test 0.40.0 SDK', { icon: '🎨', color: 'pink' });
document.body.textContent = 'Changed. Go back.';`;

export const CHECKS: Check[] = [
  { title: 'Launcher SDK', steps: ['Tap Open editor, tap the gear, turn on Allow launcher changes.', 'Run it, then go back to the launcher.'], pass: 'The open workspace has an indigo background and rocket icon; this app has a pink palette icon.', open: 'edit', app: app('sdk', 'Test 0.40.0 SDK', SDK) },
  { title: 'Icons and background', steps: ['Tap Open launcher, hold an app, tap Icon and color.', 'Type an emoji and tap done; then tap Choose photo.', 'Tap the workspace name, Customize, Choose background photo.'], pass: 'The icon shows the emoji, then the photo; the background photo sits behind the icons.', open: 'home' },
];
