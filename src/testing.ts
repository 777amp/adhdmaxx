/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.6';

export const NEWS = [{ icon: 'externaldrive', title: 'Storage and secrets', body: 'Mini-apps can now list and remove saved values and secret names.' }] as const;

export type Check = {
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

const DATA = `await host.storage.set('a', 1);
await host.secrets.set('k', 'v');
const out = [await host.storage.keys(), await host.storage.remove('a'), await host.storage.remove('a')];
out.push(await host.secrets.list(), await host.secrets.remove('k'));
return out.join(' ');`;

export const CHECKS: Check[] = [
  {
    title: 'Saved data and secrets',
    vital: true,
    app: { id: 'test-0556-data', name: 'Test 0.55.6 data', code: DATA, storage: true, secrets: true, devMode: true },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'The console shows Result: a true false k true.',
    expect: 'a true false k true',
  },
];
