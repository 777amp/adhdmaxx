/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.60.6';

export const NEWS = [
  { icon: 'arrow.uturn.backward', title: 'Undo takes back less', body: 'Typing no longer merges with a deletion or paste made just before it.' },
  { icon: 'terminal', title: 'The console stays put', body: 'Scroll up to read while a script runs. New lines no longer pull you to the bottom.' },
] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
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
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

const UNDO = `const name = 'abc';
return name;`;
const undoApp: MiniApp = { id: 'test-0606-undo', name: 'Test 0.60.6 Undo', kind: 'script', storage: false, code: UNDO };

// 40 lines over about 8 s, inside the 10 s a run has without a host call.
const LINES = `for (let i = 1; i <= 40; i++) {
  console.log('line ' + i);
  await new Promise((done) => setTimeout(done, 200));
}
return 'all 40 lines';`;
const lines: MiniApp = { id: 'test-0606-console', name: 'Test 0.60.6 Console', kind: 'script', storage: false, code: LINES };

export const CHECKS: Check[] = [
  {
    area: 'Editor',
    title: 'Undo after deleting and typing',
    open: 'edit',
    steps: ['Tap Open editor, then tap at the very end of the last line, after the semicolon.', 'Press delete once and straight away type x.', 'Tap Undo once.'],
    pass: 'Only the x goes; the semicolon stays deleted. A second Undo brings the semicolon back.',
    app: undoApp,
  },
  {
    area: 'Console',
    title: 'Reading while output arrives',
    open: 'run',
    steps: ['Tap Run. While lines are still appearing, scroll the console up and let go.', 'Wait for Finished, then scroll to the bottom.', 'Tap Restart and do not touch the console.'],
    pass: 'The view stays where you left it on the first run. After Restart it follows the newest line.',
    app: lines,
  },
];
