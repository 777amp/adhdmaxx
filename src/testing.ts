/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.8';

export const NEWS = [{ icon: 'bubble.left.and.text.bubble.right', title: 'Native dialogs', body: 'Mini-apps can show alerts, confirmations, choices and text prompts.' }] as const;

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

const DIALOGS = `await host.ui.alert('Tap OK');
const sure = await host.ui.confirm('Tap Yes', { ok: 'Yes' });
const pick = await host.ui.choose('Tap Blue', ['Red', 'Blue']);
const name = await host.ui.prompt('Tap OK', { value: 'Sam' });
return [sure, pick, name].join(' ');`;

export const CHECKS: Check[] = [
  {
    title: 'Dialogs',
    vital: true,
    app: { id: 'test-0558-dialogs', name: 'Test 0.55.8 dialogs', code: DIALOGS, storage: false, devMode: true },
    open: 'run',
    steps: ['Tap Run.', 'Follow the instruction in each of the four dialogs.'],
    pass: 'The console shows Result: true Blue Sam.',
  },
];
