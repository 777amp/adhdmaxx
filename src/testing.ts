/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.9';

export const NEWS = [{ icon: 'arrow.right.circle', title: 'Scripts work together', body: 'Mini-apps can show progress and open each other with data.' }] as const;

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

const SENDER = `await host.run.progress(0.5, 'Sending');
await new Promise((done) => setTimeout(done, 2000));
await host.run.open('Test 0.55.9 receiver', 'hello');`;

export const CHECKS: Check[] = [
  {
    title: 'Progress and hand-off',
    vital: true,
    apps: [{ id: 'test-0559-receiver', name: 'Test 0.55.9 receiver', code: 'return host.run.input;', storage: false, devMode: true }],
    app: { id: 'test-0559-sender', name: 'Test 0.55.9 sender', code: SENDER, storage: false, devMode: true },
    open: 'run',
    steps: ['Tap Run and watch for a half-filled bar.', 'Tap Open when asked.'],
    pass: 'A bar labelled Sending shows for 2 s, then the receiver logs Result: hello.',
  },
];
