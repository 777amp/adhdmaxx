/** App-scoped text files: one map per app, so no path can reach another app or the device. */
import { QUOTA } from './core.ts';
import { HostError } from './errors.ts';
import { CALL_MAX } from './limits.ts';
export type Files = Record<string, string>;
export const FS_QUOTA = 1_000_000;
const FS_COUNT = 100;

export function checkPath(path: string) {
  if (!/^[\w .-]+(\/[\w .-]+)*$/.test(path) || path.split('/').some((s) => /^\.+$/.test(s))) throw new HostError('invalid', `Bad file path: ${path}`);
}

/** A piece of a file, in characters. No range means the whole file. */
export function checkRange(value: unknown): { offset: number; length: number } | undefined {
  if (value === undefined || value === null) return undefined;
  const { offset = 0, length = CALL_MAX } = value as { offset?: unknown; length?: unknown };
  const whole = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
  if (typeof value !== 'object' || !whole(offset) || !whole(length) || length > CALL_MAX) throw new HostError('invalid', `Expected { offset, length } with length up to ${CALL_MAX}`);
  return { offset, length };
}

export function fsApply(files: Files, method: string, path: string, value?: unknown, limits = { count: FS_COUNT, size: FS_QUOTA }): { result: unknown; next?: Files } {
  if (method === 'fs.list') return { result: Object.keys(files).sort() };
  checkPath(path);
  const found = Object.hasOwn(files, path);
  if (method === 'fs.size') return { result: found ? files[path]!.length : null };
  if (method === 'fs.read') {
    const range = checkRange(value);
    return { result: !found ? null : range ? files[path]!.slice(range.offset, range.offset + range.length) : files[path] };
  }
  if (method === 'fs.remove') {
    const { [path]: _, ...next } = files;
    return { result: found, next };
  }
  if (typeof value !== 'string') throw new HostError('invalid', `host.${method} needs a string`);
  const next = { ...files, [path]: method === 'fs.append' && found ? files[path] + value : value };
  const all = Object.entries(next);
  if (all.length > limits.count || all.reduce((n, [p, t]) => n + p.length + t.length, 0) > limits.size) throw new HostError('limit', 'File storage quota exceeded');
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
