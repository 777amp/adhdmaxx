/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.5';

export const NEWS = [{ icon: 'exclamationmark.triangle', title: 'SDK error codes', body: 'Failed host calls now say why with error.code.' }] as const;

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

const CODES = `const codes = [];
for (const call of [() => host.clipboard.read(), () => host.haptics('loud')]) {
  try { await call(); } catch (e) { codes.push(e.code); }
}
return codes.join(' ');`;

export const CHECKS: Check[] = [
  {
    title: 'Error codes',
    vital: true,
    app: { id: 'test-0555-codes', name: 'Test 0.55.5 codes', code: CODES, storage: false, devMode: true },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'The console shows Result: permission invalid.',
    expect: 'permission invalid',
  },
];
