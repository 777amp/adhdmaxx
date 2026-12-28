/** App-scoped text files: one map per app, so no path can reach another app or the device. */
import { QUOTA } from './core.ts';
import { HostError } from './errors.ts';
export type Files = Record<string, string>;
export const FS_QUOTA = 1_000_000;
const FS_COUNT = 100;

export function checkPath(path: string) {
  if (!/^[\w .-]+(\/[\w .-]+)*$/.test(path) || path.split('/').some((s) => /^\.+$/.test(s))) throw new HostError('invalid', `Bad file path: ${path}`);
}

export function fsApply(files: Files, method: string, path: string, value?: unknown): { result: unknown; next?: Files } {
  if (method === 'fs.list') return { result: Object.keys(files).sort() };
  checkPath(path);
  const found = Object.hasOwn(files, path);
  if (method === 'fs.read') return { result: found ? files[path] : null };
  if (method === 'fs.remove') {
    const { [path]: _, ...next } = files;
    return { result: found, next };
  }
  if (typeof value !== 'string') throw new HostError('invalid', 'host.fs.write needs a string');
  const next = { ...files, [path]: value };
  const all = Object.entries(next);
  if (all.length > FS_COUNT || all.reduce((n, [p, t]) => n + p.length + t.length, 0) > FS_QUOTA) throw new HostError('limit', 'File storage quota exceeded');
  return { result: null, next };
}

/** host.storage over one app's saved values. */
export function storageApply(data: Record<string, unknown>, method: string, key: string, value?: unknown): { result: unknown; next?: Record<string, unknown> } {
  if (method === 'storage.keys') return { result: Object.keys(data).sort() };
  const found = Object.hasOwn(data, key);
  if (method === 'storage.get') return { result: found ? data[key] : null };
  if (method === 'storage.remove') {
    const { [key]: _, ...next } = data;
    return { result: found, next };
  }
  const next = { ...data, [key]: value };
  if (JSON.stringify(next).length > QUOTA) throw new HostError('limit', 'Storage quota exceeded');
  return { result: null, next };
}
