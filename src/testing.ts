/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.68.0';

export const NEWS = [{ icon: 'moon', title: 'Background task', body: 'Needs the new IPA. Run all also tries the background task and reports when it ran.' }] as const;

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

const jobApp = (code: string): MiniApp => ({ id: 'test-job', name: 'Test 0.68.0 Job', storage: false, devMode: true, code });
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

const downloadApp: MiniApp = { id: 'test-transfer', name: 'Test 0.68.0 Download', storage: false, devMode: true, hosts: ['example.com'], code: `const id = await host.transfer.start('https://example.com/');
for (let i = 0; i < 30; i++) {
  const item = (await host.transfer.list()).find(t => t.id === id);
  if (item.status === 'failed') throw new Error(item.error);
  if (item.status === 'done') {
    const data = await host.transfer.read(id);
    await host.transfer.remove(id);
    return data.length ? 'DOWNLOADED' : 'EMPTY';
  }
  await new Promise(ok => setTimeout(ok, 1000));
}
throw new Error('timed out');` };

const findApp: MiniApp = { id: 'test-find', name: 'Maxx Findme', storage: false, devMode: true, links: true, code: `host.ui.render({ type: 'text', value: 'GOT ' + (host.run.input ?? 'nothing') });` };

const activityApp: MiniApp = { id: 'test-activity', name: 'Test 0.68.0 Activity', storage: false, devMode: true, code: `await host.activity.show({ title: 'Test', progress: 0.5 });
await host.activity.end();
return 'ACTIVITY OK';` };
const activityStays: MiniApp = { id: 'test-activity-stays', name: 'Activity on Lock Screen', storage: false, devMode: true, code: `await host.activity.show({ title: 'Maxx timer', text: 'Still running', progress: 0.4 });
return 'SHOWN';` };

export const CHECKS: Check[] = [
  { area: 'Automatic', title: 'Live Activity starts and ends', steps: [], pass: 'ACTIVITY OK', app: activityApp, open: 'run', judge: starts('ACTIVITY OK') },
  { area: 'Widgets', title: 'Live Activity on the Lock Screen', steps: ['Run it, then lock the phone.'], pass: 'Maxx timer with a progress bar', app: activityStays, open: 'run' },
  { area: 'Widgets', title: 'Launcher widget', steps: ['Add the ADHDMaxx Mini-app widget to the Home Screen.', 'Edit it and paste adhdmaxx://run/test-find as App link.', 'Tap the widget, then Open.'], pass: 'GOT nothing', app: findApp, open: 'home' },
  { area: 'Search and share', title: 'Spotlight opens an app', steps: ['Go to the Home Screen, swipe down and search Findme.', 'Tap Maxx Findme, then Open.'], pass: 'GOT nothing', app: findApp, open: 'home' },
  { area: 'Search and share', title: 'Share text to an app', steps: ['In Notes or Safari, share the word hello to ADHDMaxx.', 'Tap Send to Maxx Findme.'], pass: 'GOT hello', app: findApp, open: 'home' },
  { area: 'Automatic', title: 'Background download', steps: [], pass: 'DOWNLOADED', app: downloadApp, open: 'run', judge: starts('DOWNLOADED') },
  { area: 'Automatic', title: 'Keep a job', steps: [], pass: 'JOB SAVED', app: saveJob, open: 'run', judge: starts('JOB SAVED') },
  { area: 'Automatic', title: 'Resume the interrupted job', steps: [], pass: 'JOB RESUMED', app: resumeJob, open: 'run', judge: starts('JOB RESUMED') },
];
