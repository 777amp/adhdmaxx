/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.16';

export const NEWS = [{ icon: 'terminal', title: 'Better diagnostics', body: 'Errors show their code and the files they passed through; the console shows build time.' }] as const;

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

export const CHECKS: Check[] = [
  {
    title: 'Error trace',
    app: {
      id: 'test-05516-trace',
      name: 'Test 0.55.16 trace',
      kind: 'script',
      storage: false,
      code: "require('./a')();",
      files: { 'a.js': "module.exports = () =>\n  require('./b')();", 'b.js': "module.exports = () => {\n  throw new Error('boom');\n};" },
    },
    open: 'run',
    steps: ['Tap Run.', 'Read the console.'],
    pass: 'The error starts b.js:2: boom, with a line at a.js:2 under it.',
  },
  {
    title: 'Timing',
    app: { id: 'test-05516-time', name: 'Test 0.55.16 time', kind: 'script', storage: false, code: "return 'ok';" },
    open: 'run',
    steps: ['Tap Run.', 'Note both numbers on the Finished line and send them back.'],
    pass: 'Finished in N ms (build M ms), then Result: ok.',
  },
];
