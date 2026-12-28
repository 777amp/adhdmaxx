/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import { zipApp } from './pack.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.54.1';

export const NEWS = [
  { icon: 'checkmark.shield', title: 'Allow at install', body: 'Switch on permissions and hosts while installing. Updates can add or remove them.' },
  { icon: 'rectangle', title: 'Quiet run screen', body: 'No console without Development mode. No bar with Top bar off.' },
] as const;

export type Check = {
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string | Uint8Array }[];
  expect?: string;
};

const perms = (version: string, needs: string[]) => zipApp({ name: 'Test 0.54.0 permissions', packageId: 'test.054.permissions', version, needs, code: "console.log('Permissions test');" });

export const CHECKS: Check[] = [
  {
    title: 'Allow at install',
    saves: [{ file: 'perms-0.54.0-v1.zip', text: perms('1.0.0', ['storage', 'net:httpbin.org']) }],
    open: 'home',
    steps: ['Tap Save perms-0.54.0-v1.zip, then Save to Files.', 'Tap Open launcher, Add, Import file, and pick it.', 'Tap Allow all, then Install.', 'Open the app’s gear.'],
    pass: 'Allow storage is on and Allowed hosts is httpbin.org.',
  },
  {
    title: 'Update changes permissions',
    saves: [{ file: 'perms-0.54.0-v2.zip', text: perms('2.0.0', ['clipboard', 'net:api.github.com']) }],
    open: 'home',
    steps: [
      'Finish check 1 first.',
      'Tap Save perms-0.54.0-v2.zip, then Save to Files.',
      'Tap Open launcher, Add, Import file, and pick it.',
      'Read the sheet, tap Allow all, then Update.',
      'Open the app’s gear.',
    ],
    pass: 'The sheet lists Storage and httpbin.org as removed. The gear has Clipboard on, Storage off and only api.github.com.',
  },
  {
    title: 'Top bar off',
    app: { id: 'test-054-bar', name: 'Test 0.54.0 bar', code: "console.log('Hidden');\ndocument.body.textContent = 'No bar';", storage: false, devMode: true, topBar: false },
    open: 'run',
    steps: ['Tap Run.', 'Tap once with two fingers, then again.', 'Swipe back from the left edge.'],
    pass: 'No top bar until the two-finger tap; the second tap hides it. The console shows, because Development mode is on.',
  },
  {
    title: 'Development mode off',
    app: { id: 'test-054-off', name: 'Test 0.54.0 off', code: "console.log('Hidden');\ndocument.body.textContent = 'Only the app';", storage: false, devMode: false, topBar: false },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'Only “Only the app” shows: no console and no top bar.',
  },
];
