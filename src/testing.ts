/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.14';

export const NEWS = [{ icon: 'terminal', title: 'Clearer errors', body: 'The console shows errors and undefined, and syntax errors point at the right line.' }] as const;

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
    title: 'Folder import and console values',
    app: {
      id: 'test-05514-run',
      name: 'Test 0.55.14 run',
      kind: 'script',
      storage: false,
      code: "console.log(new Error('boom'), undefined); return require('./lib');",
      files: { 'lib/index.js': "module.exports = 'index ok';" },
    },
    open: 'run',
    steps: ['Tap Run.', 'Read the console.'],
    pass: 'A line reads Error: boom undefined, then Result: index ok.',
    expect: 'index ok',
  },
  {
    title: 'Syntax error line',
    app: { id: 'test-05514-syntax', name: 'Test 0.55.14 syntax', kind: 'script', storage: false, code: 'const a = 1;\nconst b = );' },
    open: 'run',
    steps: ['Tap Run.', 'Tap the red error line.'],
    pass: 'The error names main.js (2:…), and the editor opens at line 2.',
  },
];
