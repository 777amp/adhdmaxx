/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.17';

export const NEWS = [{ icon: 'checkmark.seal', title: 'SDK checks', body: 'A missing .wasm file now rejects with the code invalid.' }] as const;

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
    title: 'Languages together',
    app: {
      id: 'test-05517-languages',
      name: 'Test 0.55.17 languages',
      kind: 'script',
      storage: false,
      ts: true,
      code: "import { two } from './lib';\nimport data from './data.json';\nconst wasm: any = await host.wasm('add.wasm');\nreturn wasm.add(two, data.n);",
      files: { 'lib/index.ts': 'export const two: number = 2;', 'data.json': '{"n":8}', 'add.wasm': 'AGFzbQEAAAABBwFgAn9/AX8DAgEABwcBA2FkZAAACgkBBwAgACABags=' },
    },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'Result: 10.',
    expect: '10',
  },
  {
    title: 'Missing WASM code',
    app: { id: 'test-05517-code', name: 'Test 0.55.17 code', kind: 'script', storage: false, code: "try { await host.wasm('no.wasm') } catch (e) { return e.code }" },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'Result: invalid.',
    expect: 'invalid',
  },
];
