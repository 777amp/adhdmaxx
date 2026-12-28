/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.24';

export const NEWS = [{ icon: 'memorychip', title: 'Memory and stalls', body: 'Test timings now include the host memory heap and the longest stall.' }] as const;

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

export const CHECKS: Check[] = [
  {
    area: 'Performance',
    title: 'Startup timing',
    app: {
      id: 'test-05524-timing',
      name: 'Test 0.55.24 timing',
      kind: 'script',
      storage: false,
      ts: true,
      code: 'const n: number = 2;\nreturn n + 3;',
    },
    open: 'run',
    steps: ['Tap Run.', 'Go back and tap Run on this check once more.'],
    pass: 'Result: 5 both times.',
    expect: '5',
  },
  {
    area: 'Performance',
    title: 'Export timings',
    steps: ['Run Startup timing twice first.', 'Tap Export report at the bottom and send it.'],
    pass: 'Each Timings line shows a stall and a heap reading.',
  },
];
