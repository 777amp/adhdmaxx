/** App-scoped text files: one map per app, so no path can reach another app or the device. */
import { HostError } from './errors.ts';
export type Files = Record<string, string>;
export const FS_QUOTA = 1_000_000;
const FS_COUNT = 100;

export function fsApply(files: Files, method: string, path: string, value?: unknown): { result: unknown; next?: Files } {
  if (method === 'fs.list') return { result: Object.keys(files).sort() };
  if (!/^[\w .-]+(\/[\w .-]+)*$/.test(path) || path.split('/').some((s) => /^\.+$/.test(s))) throw new HostError('invalid', `Bad file path: ${path}`);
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
