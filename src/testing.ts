/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.15';

export const NEWS = [{ icon: 'shield', title: 'Safer script runs', body: 'Called scripts cannot open photos or the share sheet, and saved state survives restarts.' }] as const;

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

const SHARER: MiniApp = { id: 'test-05515-sharer', name: 'Test 0.55.15 sharer', kind: 'script', storage: false, code: "await host.share('x');" };

export const CHECKS: Check[] = [
  {
    title: 'A called script opens nothing',
    app: {
      id: 'test-05515-caller',
      name: 'Test 0.55.15 caller',
      storage: false,
      scripts: true,
      devMode: true,
      code: "const o = await host.run.call('Test 0.55.15 sharer'); return o.status + ': ' + o.error;",
    },
    apps: [SHARER],
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'No share sheet; Result: error: Not available in a called script.',
  },
  {
    title: 'Recovery after a force quit',
    app: {
      id: 'test-05515-recover',
      name: 'Test 0.55.15 recover',
      kind: 'script',
      storage: false,
      code: "if (host.run.saved) return 'recovered ' + host.run.saved; await host.run.save('step 1'); console.log('saved'); await new Promise(() => {});",
    },
    open: 'run',
    steps: ['Tap Run.', 'When saved appears, swipe Expo Go away within 10 seconds.', 'Reopen ADHDMaxx and tap Test 0.55.15 recover in the launcher.'],
    pass: 'Result: recovered step 1.',
  },
];
