/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.62.0';

export const NEWS = [{ icon: 'square.and.arrow.up', title: 'Share text to ADHDMaxx', body: 'A first test: share text from another app and ADHDMaxx shows it. Needs the new IPA.' }] as const;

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

export const CHECKS: Check[] = [
  {
    area: 'Share',
    vital: true,
    title: 'Share text from Notes',
    steps: [
      'Install the 0.62.0 IPA with SideStore. If it asks about app extensions, keep them.',
      'In Notes, type hello, select it and tap Share.',
      'Tap ADHDMaxx in the share sheet. If it is missing, scroll the app row to More.',
    ],
    pass: 'ADHDMaxx opens and shows Received from Share: hello.',
  },
  {
    after: 'Only worth running if the test above passed.',
    area: 'Share',
    title: 'Share while ADHDMaxx is closed',
    steps: ['Force-quit ADHDMaxx.', 'In Safari, open any page, tap Share, then ADHDMaxx.'],
    pass: 'ADHDMaxx launches and shows the page address.',
  },
  {
    area: 'Links',
    vital: true,
    title: 'Screens cannot be opened by link',
    steps: ['Tap Copy link.', 'In Safari, open it and accept the prompt.'],
    pass: 'ADHDMaxx comes forward but stays where it was. Permissions does not open.',
    link: 'adhdmaxx://permissions',
  },
];
