/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { exampleZip } from './examples.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.21';

export const NEWS = [{ icon: 'circle.lefthalf.filled', title: 'React example', body: 'Shows the current theme as soon as it opens.' }] as const;

export type Check = {
  area: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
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
    area: 'UI and events',
    title: 'React theme',
    saves: [{ file: 'example-react.zip', text: exampleZip('example-react.zip') }],
    steps: [
      'In ADHDMaxx Settings, set Appearance to System.',
      'Tap Save example-react.zip, then Save to Files.',
      'In the launcher, tap Import file, pick it and update Example React.',
      'Open Example React and note the Theme line.',
      'Without leaving it, switch light or dark in Control Center.',
    ],
    pass: 'Theme shows light or dark at once, then the other after switching.',
    open: 'home',
  },
];
