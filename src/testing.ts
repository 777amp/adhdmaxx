/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.49.0';

export const NEWS = [
  { icon: 'gearshape', title: 'Gear while running', body: 'A two-finger tap now shows the gear beside Stop.' },
  { icon: 'lock.shield', title: 'Install and limits', body: 'Packages can say what they need. At most 8 requests run at once.' },
] as const;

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
    title: 'Gear and isolation probe',
    open: 'run',
    steps: ['Tap Run.', 'Tap the screen once with two fingers: the gear shows beside Stop.', 'Send me the line on screen, then tap the gear: the editor opens.'],
    pass: 'The gear opens this app’s editor. The line says blocked or available: either result is useful.',
    app: app(
      'probe-0490',
      'Test 0.49.0 probe',
      "const f = document.body.appendChild(document.createElement('iframe'));\nf.style.display = 'none';\ndocument.body.append('Child frame WebRTC: ' + (typeof f.contentWindow?.RTCPeerConnection === 'function' ? 'available' : 'blocked'));",
    ),
  },
];
