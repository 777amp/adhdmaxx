/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.53.2';

export const NEWS = [{ icon: 'plus', title: 'Cleaner Add menu', body: 'The leftover WASM test button is gone.' }] as const;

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
    title: 'Add menu',
    open: 'home',
    steps: ['Tap Open launcher, then Add.', 'Read the menu.'],
    pass: 'New script, From template and Import file are there; WASM test is not.',
  },
];
