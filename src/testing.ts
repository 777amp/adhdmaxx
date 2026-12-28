/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Workspace } from './workspaces';

export const RELEASE = '0.59.0';

export const NEWS = [{ icon: 'folder', title: 'Large files', body: 'Mini-apps can read and write files in pieces, hash them and watch for changes. Needs the new IPA.' }] as const;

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

const STREAM = `if (!host.capabilities.folders) return 'FAILED: install the 0.59.0 IPA';
const dir = (await host.folders.list()).find((f) => !f.file) ?? (await host.folders.pick());
if (!dir) return 'cancelled';
const name = 'adhdmaxx-stream.txt';
await host.folders.writeChunk(dir.id, name, 'aGVsbG8g');
const watch = await host.folders.watch(dir.id, name);
await host.folders.writeChunk(dir.id, name, 'd29ybGQ=', { offset: 6 });
const { changed } = await host.folders.changes(watch);
await host.folders.unwatch(watch);
const piece = await host.folders.readChunk(dir.id, name, { offset: 6 });
const job = await host.folders.hash(dir.id, name);
let status = await host.folders.job(job);
for (let i = 0; i < 100 && status.state === 'running'; i++) {
  await new Promise((done) => setTimeout(done, 100));
  status = await host.folders.job(job);
}
return ['changed: ' + changed, 'piece: ' + piece.data + ' ' + piece.eof, 'sha256: ' + status.result?.sha256?.slice(0, 8)].join('\\n');`;
const stream: MiniApp = { id: 'test-0590-stream', name: 'Test 0.59.0 Streaming', kind: 'script', storage: false, folders: true, code: STREAM };

export const CHECKS: Check[] = [
  {
    area: 'Folders',
    title: 'Chunks, watching and hashing',
    open: 'run',
    steps: ['Tap Run and pick a folder in iCloud Drive.'],
    pass: 'It shows changed: true, piece: d29ybGQ= true and sha256: b94d27b9.',
    app: stream,
  },
];
