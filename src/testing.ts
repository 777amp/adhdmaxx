/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.0';

export const NEWS = [{ icon: 'calendar', title: 'Date and time picker', body: 'Mini-apps can show the native iOS date and time control.' }] as const;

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

const ALIVE = `const began = Date.now();
const show = () => (document.body.textContent = 'Alive for ' + Math.round((Date.now() - began) / 1000) + ' s');
show();
setInterval(show, 1000);`;

const PICKER = `await host.ui.mount({ at: Date.now() }, (s, set) => ({
  type: 'column',
  padding: 16,
  children: [
    { type: 'datetime', title: 'Resets', value: s.at, onChange: (at) => set({ at }) },
    { type: 'text', value: new Date(s.at).toLocaleString() },
  ],
}));`;

export const CHECKS: Check[] = [
  {
    title: 'Date and time picker',
    app: { id: 'test-055-date', name: 'Test 0.55.0 date', code: PICKER, storage: false },
    open: 'run',
    steps: ['Tap Run.', 'Tap the date and pick another day.', 'Tap the time and pick another time.'],
    pass: 'The line below shows the day and time you picked.',
  },
  ...[false, true].map(
    (devMode): Check => ({
      title: devMode ? 'Stays alive in Development mode' : 'Stays alive',
      app: { id: `test-055-${devMode ? 'dev' : 'run'}`, name: `Test 0.55.0 ${devMode ? 'dev' : 'run'}`, code: ALIVE, storage: false, devMode },
      open: 'run',
      steps: ['Tap Run and wait until it reads 5 s.', 'Go to the Home Screen, wait 10 seconds, then return to Expo Go.'],
      pass: 'The count is about 15 s or more, not back at 0, and no Restart button appears.',
    }),
  ),
];
