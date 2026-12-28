/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.3';

export const NEWS = [{ icon: 'shippingbox', title: 'npm import fix', body: 'A require() written in a comment or text no longer stops a mini-app.' }] as const;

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

const COMMENTED = `// require('adhdmaxx-no-such-package')
const note = "require('adhdmaxx-also-missing')";
return 'Started';`;

export const CHECKS: Check[] = [
  {
    title: 'Commented imports',
    app: { id: 'test-0553-require', name: 'Test 0.55.3 require', code: COMMENTED, storage: false, devMode: true },
    open: 'run',
    steps: ['Tap Run.', 'Read the console.'],
    pass: 'It shows Result: Started and no package download error.',
  },
];
