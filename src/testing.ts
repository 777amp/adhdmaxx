/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.61.2';

export const NEWS = [
  { icon: 'link', title: 'Open a mini-app from a link', body: 'Turn on Allow links, then Copy link. You are asked before anything runs.' },
  { icon: 'lock.shield', title: 'Other links are ignored', body: 'A web page can no longer open screens in ADHDMaxx by address.' },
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
  /** A URL to copy and open from another app. */
  link?: string;
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

const linked: MiniApp = { id: 'test-0612-link', name: 'Test 0.61.2 Link', kind: 'script', storage: false, links: true, code: `return 'Input was: ' + (host.run.input ?? 'nothing');` };
const LINK = 'adhdmaxx://run/test-0612-link?input=hello';

export const CHECKS: Check[] = [
  {
    area: 'Links',
    vital: true,
    title: 'Open a script from Safari',
    open: 'edit',
    steps: [
      'Tap Open editor once. This adds the test script with Allow links on. Then go back here.',
      'Tap Copy link.',
      'In Safari, paste it in the address bar, tap Go, then accept the prompt to open ADHDMaxx.',
      'Tap Open in ADHDMaxx.',
    ],
    pass: 'ADHDMaxx asks first, showing Input: hello. After Open, the script shows: Input was: hello.',
    app: linked,
    link: LINK,
  },
  {
    after: 'Uses the test script from the test above.',
    area: 'Links',
    title: 'Link while ADHDMaxx is closed',
    steps: ['Tap Copy link.', 'Force-quit ADHDMaxx.', 'Open the link from Safari again and tap Open.'],
    pass: 'The app launches, asks, then shows: Input was: hello.',
    link: LINK,
  },
  {
    after: 'Uses the test script from the first test.',
    area: 'Links',
    title: 'Switch off blocks the link',
    open: 'edit',
    steps: ['Tap Open editor, turn Allow links off, then go back here.', 'Tap Copy link and open it from Safari.'],
    pass: 'ADHDMaxx says Link not allowed and nothing runs.',
    link: LINK,
  },
  {
    area: 'Links',
    vital: true,
    title: 'Screens cannot be opened by link',
    steps: ['Tap Copy link.', 'Open it from Safari.'],
    pass: 'ADHDMaxx comes forward but stays where it was. Permissions does not open.',
    link: 'adhdmaxx://permissions',
  },
];
