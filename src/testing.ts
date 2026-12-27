/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import { exampleZip } from './examples.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.52.0';

export const NEWS = [{ icon: 'exclamationmark.shield', title: 'Network warning', body: 'Allowed hosts is not a hard limit. The app now says so.' }] as const;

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

export const CHECKS: Check[] = [
  {
    title: 'Network warning',
    open: 'home',
    steps: ['Tap Save below, then Save to Files.', 'Tap Open launcher, +, Import file and pick example-page.zip.', 'Read the sheet, then tap Cancel.'],
    pass: 'The sheet says Allowed hosts can be bypassed.',
    saves: [{ file: 'example-page.zip', text: exampleZip('example-page.zip') }],
  },
];
