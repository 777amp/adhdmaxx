/** Pure parts of the saved-data browser (P-L03). */
import { strToU8, zipSync } from 'fflate';
import { CALL_MAX } from './limits.ts';

/** One level of `host.fs` paths: its folders with file counts, then its files. */
export function level(paths: string[], dir: string) {
  const prefix = dir ? `${dir}/` : '';
  const folders = new Map<string, number>();
  const files: string[] = [];
  for (const path of paths) {
    if (!path.startsWith(prefix)) continue;
    const [head, ...rest] = path.slice(prefix.length).split('/');
    if (rest.length) folders.set(head!, (folders.get(head!) ?? 0) + 1);
    else files.push(head!);
  }
  return { folders: [...folders].map(([name, count]) => ({ name, path: prefix + name, count })), files: files.map((name) => ({ name, path: prefix + name })) };
}

export const quoteName = (name: string) => `"${name.replace(/"/g, '""')}"`;

export const asText = (value: unknown) => (typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? 'null'));

export const exportName = (name: string) => name.replace(/[^\w.-]+/g, '_').slice(-100) || 'data';

/** A whole file, however large, in pieces that each fit one host call. */
export async function readWhole(fs: (method: string, value?: unknown) => Promise<unknown>, piece = CALL_MAX) {
  const size = (await fs('fs.size')) as number | null;
  if (size === null) return null;
  let text = '';
  for (let offset = 0; offset < size; offset += piece) text += (await fs('fs.read', { offset, length: piece })) as string;
  return text;
}

/** Keep each selected file at its original path when downloading several as one archive. */
export function zipFiles(files: Record<string, string>) {
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));
}

/** Expand selected files and folders to the concrete files that should be downloaded. */
export function expandFileSelection(paths: string[], files: string[]) {
  return files.filter((file) => paths.some((path) => file === path || file.startsWith(`${path}/`)));
}
