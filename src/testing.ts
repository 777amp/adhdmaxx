/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.11';

export const NEWS = [{ icon: 'hand.raised', title: 'Ask for permission', body: 'Mini-apps can check what they may do and ask you for more.' }] as const;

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

const ASK = `const before = (await host.permissions.list()).includes('clipboard');
const ok = await host.permissions.request('clipboard');
await host.clipboard.write('ok');
return [before, ok, await host.clipboard.read()].join(' ');`;

export const CHECKS: Check[] = [
  {
    title: 'Ask for a permission',
    vital: true,
    app: { id: 'test-05511-ask', name: 'Test 0.55.11 ask', code: ASK, storage: false, devMode: true },
    open: 'run',
    steps: ['Tap Run.', 'Tap Allow.'],
    pass: 'The console shows Result: false true ok.',
    expect: 'false true ok',
  },
];
