/** host.folders: folders and files the user picked in Files. Grants are per mini-app; the native side is injected. */
import { errorCode, HostError } from './errors.ts';
import { CALL_MAX } from './limits.ts';

export type Grant = { id: string; name: string; bookmark: string; file?: boolean };
export type Picked = { bookmark: string; name: string };
export type Op = 'entries' | 'read' | 'write' | 'stat' | 'mkdir' | 'move' | 'delete' | 'readChunk' | 'writeChunk';
export type JobOp = 'zip' | 'unzip' | 'hash';
export type FolderBridge = {
  /** Null when cancelled. */
  pick(): Promise<Picked | null>;
  pickFile(): Promise<Picked | null>;
  /** bookmark is set when iOS reported the old one stale. */
  run(bookmark: string, op: Op, path: string, text: string | null, extra: Record<string, string>): Promise<{ value?: unknown; bookmark?: string }>;
  start(bookmark: string, op: JobOp, path: string, dest: string): Promise<string>;
  job(id: string): Promise<Record<string, unknown>>;
  cancel(id: string): Promise<void>;
  watch(bookmark: string, path: string): Promise<string>;
  changes(id: string): Promise<{ changed: boolean; version: string }>;
  unwatch(id: string): Promise<void>;
};
export type GrantStore = { load(app: string): Promise<Grant[]>; change(app: string, fn: (grants: Grant[]) => Grant[]): Promise<void> };
const MAX_GRANTS = 10;
const MAX_WRITE = CALL_MAX;
export const MAX_ACTIVE_JOBS = 4;
export const MAX_WATCHES = 4;
const MAX_CHUNK = 262_144;

const relative = (value: unknown, optional: boolean) => {
  if (optional && (value === undefined || value === null || value === '')) return '';
  if (typeof value !== 'string' || !value || value.length > 500 || value.includes('\0') || value.split('/').some((s) => s === '' || s === '.' || s === '..'))
    throw new HostError('invalid', 'Expected a relative path inside the folder, without . or ..');
  return value;
};

/** Native rejections carry our codes; anything else is "failed". */
export const native = async <T>(job: Promise<T>) => {
  try {
    return await job;
  } catch (e) {
    const code = errorCode(Object.assign(new HostError('failed', ''), { code: (e as { code?: string }).code }));
    throw new HostError(['permission', 'invalid', 'limit', 'conflict', 'cancelled'].includes(code) ? code : 'failed', e instanceof Error ? e.message : String(e));
  }
};

/** Job ids by the mini-app that started them, so no other can read or cancel one. */
const jobs = new Map<string, { app: string; done: boolean }>();

/** Stops everything a mini-app left running. Called when its screen closes. */
export function releaseFolders(bridge: FolderBridge | null, app: string) {
  for (const [id, job] of jobs) {
    if (job.app !== app) continue;
    jobs.delete(id);
    if (!job.done) void bridge?.cancel(id).catch(() => {});
  }
  for (const [id, owner] of watches) {
    if (owner !== app) continue;
    watches.delete(id);
    void bridge?.unwatch(id).catch(() => {});
  }
}

/** Watch ids by mini-app, like jobs. */
const watches = new Map<string, string>();
const count = (value: unknown, fallback: number) => {
  const n = value ?? fallback;
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) throw new HostError('invalid', 'Expected a whole number of bytes');
  return String(n);
};

const object = (value: unknown) => (value ?? {}) as Record<string, unknown>;

export async function folderCall(bridge: FolderBridge | null, store: GrantStore, app: string, method: string, id: string, value?: unknown, signal?: AbortSignal): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'Folders need the ADHDMaxx development build');
  if (method === 'folders.list') return (await store.load(app)).map(({ id, name, file }) => ({ id, name, ...(file ? { file } : {}) }));
  if (method === 'folders.pick' || method === 'folders.pickFile') {
    const full = () => new HostError('limit', `At most ${MAX_GRANTS} folders and files; remove one first`);
    if ((await store.load(app)).length >= MAX_GRANTS) throw full();
    if (signal?.aborted) throw new HostError('cancelled', 'Run ended');
    const file = method === 'folders.pickFile';
    const picked = await native(file ? bridge.pickFile() : bridge.pick());
    if (signal?.aborted) throw new HostError('cancelled', 'Run ended');
    if (!picked) return null;
    const grant = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, ...picked, ...(file ? { file } : {}) };
    await store.change(app, (all) => [...all, grant]);
    return { id: grant.id, name: grant.name, ...(file ? { file } : {}) };
  }
  if (method === 'folders.job' || method === 'folders.cancel') {
    const job = jobs.get(id);
    if (job?.app !== app) throw new HostError('invalid', 'No such job');
    if (method === 'folders.cancel') {
      await native(bridge.cancel(id));
      return null;
    }
    const status = await native(bridge.job(id));
    if (status.state !== 'running') job.done = true;
    return status;
  }
  if (method === 'folders.changes' || method === 'folders.unwatch') {
    if (watches.get(id) !== app) throw new HostError('invalid', 'No such watcher');
    if (method === 'folders.changes') return native(bridge.changes(id));
    watches.delete(id);
    await native(bridge.unwatch(id));
    return null;
  }
  const grant = (await store.load(app)).find((g) => g.id === id);
  if (signal?.aborted) throw new HostError('cancelled', 'Run ended');
  if (method === 'folders.remove') {
    await store.change(app, (all) => all.filter((g) => g.id !== id));
    return !!grant;
  }
  if (!grant) throw new HostError('permission', 'No folder with that id was granted to this mini-app');
  /** A file grant is the file itself: it takes no path. */
  const at = (path: unknown, optional = false) => {
    if (!grant.file) return relative(path, optional);
    if (path !== undefined && path !== null && path !== '') throw new HostError('invalid', 'A picked file takes an empty path');
    return '';
  };
  if (method === 'folders.watch') {
    if ([...watches.values()].filter((a) => a === app).length >= MAX_WATCHES) throw new HostError('limit', 'Too many watchers');
    const watch = await native(bridge.watch(grant.bookmark, at(value, true)));
    if (signal?.aborted) {
      await bridge.unwatch(watch).catch(() => {});
      throw new HostError('cancelled', 'Run ended');
    }
    watches.set(watch, app);
    return watch;
  }
  if (method === 'folders.zip' || method === 'folders.unzip' || method === 'folders.hash') {
    const hash = method === 'folders.hash';
    if (grant.file && !hash) throw new HostError('invalid', 'Archive jobs need a folder');
    if ([...jobs.values()].filter((j) => j.app === app && !j.done).length >= MAX_ACTIVE_JOBS) throw new HostError('limit', 'Too many jobs running');
    const zip = method === 'folders.zip';
    const { path, to } = object(value);
    const job = await native(hash ? bridge.start(grant.bookmark, 'hash', at(value), '') : bridge.start(grant.bookmark, zip ? 'zip' : 'unzip', relative(path, zip), relative(to, false)));
    if (signal?.aborted) {
      await bridge.cancel(job).catch(() => {});
      throw new HostError('cancelled', 'Run ended');
    }
    jobs.set(job, { app, done: false });
    return job;
  }
  const op = method.slice('folders.'.length) as Op;
  const args = ['write', 'move', 'delete', 'readChunk', 'writeChunk'].includes(op) ? object(value) : { path: value };
  const extra: Record<string, string> = {};
  let text: string | null = null;
  if (op === 'write') {
    if (typeof args.text !== 'string' || args.text.length > MAX_WRITE) throw new HostError('invalid', `Expected text of at most ${MAX_WRITE} characters`);
    text = args.text;
    if (args.ifVersion !== undefined) {
      if (typeof args.ifVersion !== 'string' || args.ifVersion.length > 80) throw new HostError('invalid', 'Expected ifVersion from stat or write');
      extra.ifVersion = args.ifVersion;
    }
  }
  if (op === 'readChunk') {
    extra.offset = count(args.offset, 0);
    extra.length = count(args.length, 65_536);
    if (Number(extra.length) < 1 || Number(extra.length) > MAX_CHUNK) throw new HostError('invalid', `Expected a length from 1 to ${MAX_CHUNK}`);
  }
  if (op === 'writeChunk') {
    if (typeof args.data !== 'string' || args.data.length > MAX_WRITE || args.data.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(args.data))
      throw new HostError('invalid', `Expected base64 of at most ${MAX_WRITE} characters`);
    text = args.data;
    extra.offset = count(args.offset, 0);
  }
  if (op === 'delete' && args.recursive === true) extra.recursive = '1';
  if (grant.file && (op === 'mkdir' || op === 'move' || op === 'delete' || op === 'entries')) throw new HostError('invalid', `${op} needs a folder`);
  const path = at(args.path, op === 'entries' || op === 'stat');
  if (op === 'move') extra.to = relative(args.to, false);
  const out = await native(bridge.run(grant.bookmark, op, path, text, extra));
  const fresh = out.bookmark;
  if (fresh) await store.change(app, (all) => all.map((g) => (g.id === id ? { ...g, bookmark: fresh } : g)));
  return out.value ?? null;
}
