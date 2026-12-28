/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import { exampleZip } from './examples.ts';
import type { Workspace } from './workspaces';

export const RELEASE = '0.55.20';

export const NEWS = [{ icon: 'checklist', title: 'Test report', body: 'Settings > Testing groups checks, records results and exports them. Two new example packages.' }] as const;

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
    area: 'Packages',
    title: 'Vault example',
    saves: [{ file: 'example-vault.zip', text: exampleZip('example-vault.zip') }],
    steps: ['Tap Save example-vault.zip, then Save to Files.', 'In the launcher, tap Import file, pick it and allow Storage and Secrets.', 'Run Example vault.'],
    pass: 'Result: hello, files 1, secrets token.',
    open: 'home',
  },
  {
    area: 'UI and events',
    title: 'React example',
    saves: [{ file: 'example-react.zip', text: exampleZip('example-react.zip') }],
    steps: ['Save and import example-react.zip the same way.', 'Open Example React while online and tap Add one.', 'Switch the phone between light and dark.'],
    pass: 'Count goes up and Theme shows the new mode.',
    open: 'home',
  },
  {
    area: 'Runtime',
    title: 'Recovery after a full quota',
    app: {
      id: 'test-05519-quota',
      name: 'Test 0.55.19 quota',
      kind: 'script',
      storage: true,
      code: "let code = 'none';\ntry { await host.fs.write('big.txt', 'x'.repeat(1100000)) } catch (e) { code = e.code }\nawait host.fs.write('small.txt', 'ok');\nreturn code + ' ' + (await host.fs.read('small.txt'));",
    },
    open: 'run',
    steps: ['Tap Run.'],
    pass: 'Result: limit ok.',
    expect: 'limit ok',
  },
  {
    area: 'Runtime',
    title: 'Export the report',
    steps: ['Mark the checks above Passed or Failed.', 'Tap Export report at the bottom.'],
    pass: 'The share sheet holds each check with your mark.',
  },
];
