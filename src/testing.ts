/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.10';

export const NEWS = [{ icon: 'shippingbox', title: 'Better modules', body: 'Scripts can use import() and load WebAssembly that needs imports.' }] as const;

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

const MODULES = `const two = await import('./two.js');
const wasm = await host.wasm('g.wasm', { env: { f: () => 40 } });
return two.default + wasm.g();`;
/** g() returns what the imported env.f returns. */
const G_WASM = 'AGFzbQEAAAABBQFgAAF/AgkBA2VudgFmAAADAgEABwUBAWcAAQoGAQQAEAAL';

export const CHECKS: Check[] = [
  {
    title: 'Modules and WebAssembly',
    vital: true,
    app: { id: 'test-05510-modules', name: 'Test 0.55.10 modules', code: MODULES, files: { 'two.js': 'export default 2;', 'g.wasm': G_WASM }, storage: false, devMode: true },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'The console shows Result: 42.',
    expect: '42',
  },
];
