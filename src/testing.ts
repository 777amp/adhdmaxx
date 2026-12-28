/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.7';

export const NEWS = [{ icon: 'network', title: 'Better requests', body: 'Mini-apps can cancel requests, set a timeout and read JSON.' }] as const;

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

const NET = `const stop = new AbortController();
const first = host.fetch('https://example.com', { signal: stop.signal });
stop.abort();
const out = [];
try { await first; out.push('finished'); } catch (e) { out.push(e.code); }
out.push((await host.fetch('https://example.com', { timeout: 10000 })).status);
return out.join(' ');`;

export const CHECKS: Check[] = [
  {
    title: 'Cancel a request',
    vital: true,
    app: { id: 'test-0557-net', name: 'Test 0.55.7 net', code: NET, storage: false, hosts: ['example.com'], devMode: true },
    open: 'run',
    steps: ['Stay online and tap Run.'],
    pass: 'The console shows Result: cancelled 200.',
    expect: 'cancelled 200',
  },
];
