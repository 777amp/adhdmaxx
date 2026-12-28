/** host.folders: folders the user picked in Files. Grants are per mini-app; the native side is injected. */
import { errorCode, HostError } from './errors.ts';

export type Grant = { id: string; name: string; bookmark: string };
export type FolderBridge = {
  /** Null when cancelled. */
  pick(): Promise<{ bookmark: string; name: string } | null>;
  /** bookmark is set when iOS reported the old one stale. */
  run(bookmark: string, op: 'entries' | 'read' | 'write', path: string, text: string | null): Promise<{ value?: unknown; bookmark?: string }>;
};
export type GrantStore = { load(app: string): Promise<Grant[]>; change(app: string, fn: (grants: Grant[]) => Grant[]): Promise<void> };
const MAX_GRANTS = 10;
const MAX_WRITE = 80_000;

const relative = (value: unknown, optional: boolean) => {
  if (optional && (value === undefined || value === null || value === '')) return '';
  if (typeof value !== 'string' || !value || value.length > 500 || value.includes('\0') || value.split('/').some((s) => s === '' || s === '.' || s === '..'))
    throw new HostError('invalid', 'Expected a relative path inside the folder, without . or ..');
  return value;
};

/** Native rejections carry our codes; anything else is "failed". */
const native = async <T>(job: Promise<T>) => {
  try {
    return await job;
  } catch (e) {
    const code = errorCode(Object.assign(new HostError('failed', ''), { code: (e as { code?: string }).code }));
    throw new HostError(['permission', 'invalid', 'limit'].includes(code) ? code : 'failed', e instanceof Error ? e.message : String(e));
  }
};

export async function folderCall(bridge: FolderBridge | null, store: GrantStore, app: string, method: string, id: string, value?: unknown) {
  if (!bridge) throw new HostError('unsupported', 'Folders need the ADHDMaxx development build 0.57.0 or newer');
  if (method === 'folders.list') return (await store.load(app)).map(({ id, name }) => ({ id, name }));
  if (method === 'folders.pick') {
    const full = () => new HostError('limit', `At most ${MAX_GRANTS} folders; remove one first`);
    if ((await store.load(app)).length >= MAX_GRANTS) throw full();
    const picked = await native(bridge.pick());
    if (!picked) return null;
    const grant = { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, ...picked };
    await store.change(app, (all) => [...all, grant]);
    return { id: grant.id, name: grant.name };
  }
  const grant = (await store.load(app)).find((g) => g.id === id);
  if (method === 'folders.remove') {
    await store.change(app, (all) => all.filter((g) => g.id !== id));
    return !!grant;
  }
  if (!grant) throw new HostError('permission', 'No folder with that id was granted to this mini-app');
  const op = method === 'folders.entries' ? 'entries' : method === 'folders.read' ? 'read' : 'write';
  const { path, text = null } = op === 'write' ? ((value ?? {}) as { path?: unknown; text?: unknown }) : { path: value };
  if (op === 'write' && (typeof text !== 'string' || text.length > MAX_WRITE)) throw new HostError('invalid', `Expected text of at most ${MAX_WRITE} characters`);
  const out = await native(bridge.run(grant.bookmark, op, relative(path, op === 'entries'), text as string | null));
  const fresh = out.bookmark;
  if (fresh) await store.change(app, (all) => all.map((g) => (g.id === id ? { ...g, bookmark: fresh } : g)));
  return op === 'write' ? null : (out.value ?? null);
}
