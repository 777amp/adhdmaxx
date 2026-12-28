/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.12';

export const NEWS = [{ icon: 'terminal', title: 'Scripts', body: 'Mark a mini-app as a script to run it once and see its result.' }] as const;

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

const SCRIPT = `try {
  await host.ui.render({ type: 'divider' });
} catch (e) {
  return 'no screen: ' + e.code;
}`;

export const CHECKS: Check[] = [
  {
    title: 'Run a script',
    vital: true,
    app: { id: 'test-05512-script', name: 'Test 0.55.12 script', kind: 'script', code: SCRIPT, storage: false },
    open: 'run',
    steps: ['Tap Run.', 'Wait 10 seconds.', 'Tap Run again.'],
    pass: 'Both runs show Finished and Result: no screen: unsupported, with no error.',
    expect: 'no screen: unsupported',
  },
];
