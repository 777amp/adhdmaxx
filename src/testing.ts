/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.63.15';

export const NEWS = [{ icon: 'clock.arrow.circlepath', title: 'Resumable jobs', body: 'Apps can keep progress and a checkpoint, then resume after being stopped.' }] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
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

const starts =
  (word: string) =>
  (runs: Run[]): Mark | undefined =>
    runs.some((r) => r.output.startsWith(word)) ? 'pass' : undefined;

const jobApp = (code: string): MiniApp => ({ id: 'test-job', name: 'Test 0.63.15 Job', storage: false, devMode: true, code });
const saveJob = jobApp(`await host.job.clear();
await host.job.save({ progress: 0.5, checkpoint: { next: 3 } });
const job = await host.job.get();
if (job.status !== 'running') throw new Error('status ' + job.status);
return 'JOB SAVED';`);
const resumeJob = jobApp(`const job = await host.job.get();
if (!job || job.status !== 'interrupted' || job.checkpoint.next !== 3) throw new Error(JSON.stringify(job));
await host.job.save({ progress: 0.9 });
const done = await host.job.done('ok');
if (done.id !== job.id || done.status !== 'done') throw new Error(JSON.stringify(done));
await host.job.clear();
return 'JOB RESUMED';`);

export const CHECKS: Check[] = [
  { area: 'Automatic', title: 'Keep a job', steps: [], pass: 'JOB SAVED', app: saveJob, open: 'run', judge: starts('JOB SAVED') },
  { area: 'Automatic', title: 'Resume the interrupted job', steps: [], pass: 'JOB RESUMED', app: resumeJob, open: 'run', judge: starts('JOB RESUMED') },
];
