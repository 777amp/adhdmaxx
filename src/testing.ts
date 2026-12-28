/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { KIT, PAGE, REACT, VAULT } from './examples.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.56.1';

export const NEWS = [{ icon: 'checklist', title: 'Development build checks', body: 'Settings shows which app you are running, and Testing covers the installed build.' }] as const;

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

const fixture = (id: string, name: string, extra: Partial<MiniApp> & { code: string }): MiniApp => ({ id: `test-0561-${id}`, name: `Test 0.56.1 ${name}`, storage: false, ...extra });

const DEVICE = `const out = [];
const step = async (name, job) => {
  try {
    out.push(name + ': ' + (await job()));
  } catch (e) {
    out.push(name + ': FAILED ' + e.message);
  }
};
await step('clipboard', async () => { await host.clipboard.write('ok'); return host.clipboard.read(); });
await step('haptics', async () => { await host.haptics('success'); return 'ok'; });
await step('location', async () => ((await host.location()) ? 'ok' : 'none'));
await step('notify', async () => { await host.notify.schedule('t0561', { title: 'ADHDMaxx test', seconds: 10 }); return 'in 10 s'; });
return out.join('\\n');`;

export const CHECKS: Check[] = [
  {
    area: 'Build',
    vital: true,
    title: 'Development build connects',
    open: 'settings',
    steps: [
      'Turn on Tailscale and open the installed ADHDMaxx app, not Expo Go.',
      'Enter the same server address you use in Expo Go, starting with http://.',
      'Open Settings.',
      'Shake the phone and tap Reload.',
    ],
    pass: 'Running in says Development build, version is 0.56.1, and it loads again after Reload.',
  },
  {
    area: 'Runtime',
    title: 'TypeScript, WASM, storage, network',
    open: 'run',
    steps: ['Tap Run and allow what it asks.', 'Tap Add one, then Save total, then Request.'],
    pass: 'Total is 1, it says Saved 1, and Status 200.',
    app: fixture('kit', 'Kit', { code: KIT.code, files: KIT.files, ts: true, storage: true, hosts: ['httpbin.org'] }),
  },
  {
    area: 'Runtime',
    title: 'HTML page',
    open: 'run',
    steps: ['Tap Run.', 'Tap Greet.'],
    pass: 'A styled page shows Hello there.',
    app: fixture('page', 'Page', { code: PAGE.code, files: PAGE.files }),
  },
  {
    area: 'Runtime',
    title: 'React TSX from npm',
    open: 'run',
    steps: ['Tap Run while online.', 'Tap Add one.'],
    pass: 'Count becomes 1 and Theme shows light or dark.',
    app: fixture('react', 'React', { code: REACT.code, files: REACT.files, ts: true }),
  },
  {
    area: 'Runtime',
    title: 'Script, files and secrets',
    open: 'run',
    steps: ['Tap Run and allow what it asks.'],
    pass: 'The result starts with hello and lists the secret token.',
    app: fixture('vault', 'Vault', { kind: 'script', code: VAULT.code, storage: true, secrets: true }),
  },
  {
    area: 'Permissions',
    title: 'Clipboard, haptics, location, notification',
    open: 'run',
    steps: ['Tap Run and allow every prompt.', 'Lock the phone and wait 10 seconds.'],
    pass: 'No line says FAILED, you feel a tap, and the notification arrives.',
    app: fixture('device', 'Device', { kind: 'script', code: DEVICE, clipboard: true, location: true, notify: true }),
  },
  {
    area: 'Migration',
    title: 'Fresh install starts clean',
    open: 'home',
    steps: ['Tap Open launcher.', 'Force-quit ADHDMaxx, reopen it and connect again.'],
    pass: 'The test apps you opened are still there.',
  },
];
