/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.13';

export const NEWS = [
  { icon: 'square.stack', title: 'Scripts and apps', body: 'The launcher lists them separately when you have both.' },
  { icon: 'terminal', title: 'Script calls', body: 'With Allow running scripts, a mini-app can run a script and use its result.' },
] as const;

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

const DOUBLE: MiniApp = { id: 'test-05513-double', name: 'Test 0.55.13 double', kind: 'script', code: 'return host.run.input * 2;', storage: false };
const LOOP: MiniApp = { id: 'test-05513-loop', name: 'Test 0.55.13 loop', kind: 'script', code: 'await new Promise(() => {});', storage: false };
const CALLER: MiniApp = {
  id: 'test-05513-caller',
  name: 'Test 0.55.13 caller',
  storage: false,
  scripts: true,
  devMode: true,
  code: `const a = await host.run.call('Test 0.55.13 double', { input: 21 });
const b = await host.run.call('Test 0.55.13 loop', { timeout: 1000 });
return a.status + ' ' + a.result + ', ' + b.status;`,
};
const RECOVER: MiniApp = {
  id: 'test-05513-recover',
  name: 'Test 0.55.13 recover',
  kind: 'script',
  storage: false,
  code: `if (host.run.saved) return 'recovered ' + host.run.saved;
await host.run.save(1);
throw new Error('stop here');`,
};

export const CHECKS: Check[] = [
  {
    title: 'Scripts are listed apart',
    apps: [CALLER, DOUBLE],
    open: 'home',
    steps: ['Tap Open launcher.', 'Scroll through the Home workspace.'],
    pass: 'Headings Apps and Scripts; the caller is under Apps, the double script under Scripts.',
  },
  {
    title: 'Call a script',
    vital: true,
    app: CALLER,
    apps: [DOUBLE, LOOP],
    open: 'run',
    steps: ['Tap Run.', 'Wait 5 seconds and read the console.'],
    pass: 'Result: ok 42, timeout.',
  },
  {
    title: 'Recover a failed script',
    app: RECOVER,
    open: 'run',
    steps: ['Tap Run. It fails with stop here.', 'Tap Restart.'],
    pass: 'The second run shows Result: recovered 1.',
  },
];
