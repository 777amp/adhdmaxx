/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.61.0';

export const NEWS = [
  { icon: 'square.stack.3d.up', title: 'Run scripts from Shortcuts', body: 'Turn on Allow in Shortcuts for a script, then use the Run Script action. Needs the 0.61.0 IPA.' },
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

const ECHO = `return 'Input was: ' + (host.run.input ?? 'nothing');`;
const echo: MiniApp = { id: 'test-0610-shortcut', name: 'Test 0.61.0 Shortcut', kind: 'script', storage: false, shortcuts: true, code: ECHO };

export const CHECKS: Check[] = [
  {
    area: 'Shortcuts',
    vital: true,
    title: 'Run a script and get its result',
    open: 'run',
    steps: [
      'Tap Run once. This adds the test script and should show: Input was: nothing.',
      'In the Shortcuts app, make a new shortcut and add the ADHDMaxx action Run Script.',
      'Choose Test 0.61.0 Shortcut, set Input to hello, add the action Show Result, then run it.',
    ],
    pass: 'ADHDMaxx opens and runs the script. Going back to Shortcuts shows: Input was: hello.',
    app: echo,
  },
  {
    after: 'Uses the shortcut from the test above.',
    area: 'Shortcuts',
    title: 'Run while ADHDMaxx is closed',
    steps: ['Force-quit ADHDMaxx.', 'Run the same shortcut again.'],
    pass: 'The app launches, runs the script and Shortcuts shows: Input was: hello.',
  },
  {
    after: 'Uses the shortcut from the first test.',
    area: 'Shortcuts',
    title: 'Permission off blocks it',
    open: 'edit',
    steps: ['Tap Open editor and turn Allow in Shortcuts off.', 'Run the same shortcut again.'],
    pass: 'It fails with a message and the script does not run.',
    app: echo,
  },
];
