/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.54.2';

export const NEWS = [{ icon: 'play.circle', title: 'Apps stay open', body: 'Leaving ADHDMaxx no longer ends the running mini-app.' }] as const;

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

const ALIVE = "const began = Date.now();\\nconst show = () => (document.body.textContent = 'Alive for ' + Math.round((Date.now() - began) / 1000) + ' s');\\nshow();\\nsetInterval(show, 1000);";

export const CHECKS: Check[] = [false, true].map((devMode) => ({
  title: devMode ? 'Stays alive in Development mode' : 'Stays alive',
  app: { id: `test-0542-${devMode ? 'dev' : 'run'}`, name: `Test 0.54.2 ${devMode ? 'dev' : 'run'}`, code: ALIVE, storage: false, devMode },
  open: 'run',
  steps: ['Tap Run and wait until it reads 5 s.', 'Go to the Home Screen, wait 10 seconds, then return to Expo Go.'],
  pass: 'The count is about 15 s or more, not back at 0, and no Restart button appears.',
}));
