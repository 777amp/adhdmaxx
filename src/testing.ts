/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.56.0';

export const NEWS = [{ icon: 'shippingbox', title: 'iPhone build', body: 'A manual workflow now builds an unsigned IPA.' }] as const;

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
    area: 'Build',
    title: 'Expo Go still loads',
    open: 'settings',
    steps: ['Close Expo Go completely.', 'Open ADHDMaxx in Expo Go again.', 'Open Settings.'],
    pass: 'The app loads and shows version 0.56.0.',
  },
];
