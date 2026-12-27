/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.51.0';

export const NEWS = [{ icon: 'lock.shield', title: 'Tighter sandbox', body: 'Child frames can no longer be used to get around Allowed hosts.' }] as const;

const app = (id: string, name: string, code: string) => ({ id: `test-${id}`, name, code, storage: false });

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

export const CHECKS: Check[] = [
  {
    title: 'Sandbox probe',
    open: 'run',
    steps: ['Tap Run.', 'Send me the three lines.'],
    pass: 'All three say blocked.',
    app: app(
      'probe-0510',
      'Test 0.51.0 probe',
      `const seen = (name, get) => {
  let open = false;
  try { open = typeof get()?.RTCPeerConnection === 'function'; } catch {}
  document.body.appendChild(document.createElement('p')).textContent = name + ': ' + (open ? 'available' : 'blocked');
};
const f = document.body.appendChild(document.createElement('iframe'));
seen('element', () => f.contentWindow);
seen('index', () => window.frames[0]);
const box = document.body.appendChild(document.createElement('div'));
box.innerHTML = '<iframe srcdoc="x"></iframe>';
seen('markup', () => window.frames[1]);`,
    ),
  },
];
