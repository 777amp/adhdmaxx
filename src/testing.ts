/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import { exampleZip, EXAMPLES } from './examples.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.48.0';

export const NEWS = [{ icon: 'shippingbox', title: 'Example packages', body: 'A TypeScript kit and an HTML page you can install and read.' }] as const;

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
    title: 'Example packages',
    open: 'home',
    steps: [
      'Tap both Save buttons below and choose Save to Files.',
      'Tap Open launcher, +, Import file, pick example-kit.zip and Install. Repeat with example-page.zip.',
      'Open Example kit. Tap Add one twice: the number shows 2.',
      'In the gear turn on Allow storage and add httpbin.org to Allowed hosts. Run again, then tap Save total and Request.',
      'Open Example page, type a name with the keyboard up and tap Greet. Exit.',
    ],
    pass: 'Kit shows Saved and Status 200. The page greets you and the keyboard hides nothing.',
    saves: EXAMPLES.map(({ file }) => ({ file, text: exampleZip(file) })),
  },
];
