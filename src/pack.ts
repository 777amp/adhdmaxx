import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

export const ZIP_MAX = 1_000_000;
const TOTAL = 500_000;
const COUNT = 50;
export const ENTRY = 'main.js';
export type Pack = { name: string; code: string; files: Record<string, string>; folder?: string; tags?: string[]; ts?: boolean };

/** Relative .js/.json/.html/.css paths only: no traversal, no reserved names. */
export function checkFiles(files: Record<string, string>) {
  const all = Object.entries(files);
  if (all.length > COUNT || all.reduce((n, [, t]) => n + t.length, 0) > TOTAL) throw new Error('Too many or too large files');
  for (const [path, text] of all) {
    if (!/^[\w .-]+(\/[\w .-]+)*\.(js|ts|json|html|css)$/i.test(path) || path.split('/').some((s) => /^\.+$/.test(s))
      || path === ENTRY || path === 'main.ts' || path === 'manifest.json') throw new Error(`File not allowed: ${path}`);
    if (text.includes('\0')) throw new Error(`Not a text file: ${path}`);
  }
}

export function zipApp({ name, code, files = {}, folder, tags, ts }: Omit<Pack, 'files'> & { files?: Pack['files'] }): Uint8Array {
  const entry = ts ? 'main.ts' : ENTRY;
  const all = { ...files, 'manifest.json': JSON.stringify({ manifest: 1, name, entry, folder, tags }), [entry]: code };
  return zipSync(Object.fromEntries(Object.entries(all).map(([p, t]) => [p, strToU8(t)])));
}

export function parseZip(bytes: Uint8Array): Pack {
  if (bytes.length > ZIP_MAX) throw new Error('File is too large');
  let count = 0, total = 0;
  const raw = unzipSync(bytes, {
    // Sizes are checked before inflating.
    filter: (f) => {
      if (f.name.endsWith('/') || /(^|\/)(__MACOSX\/|\.DS_Store$)/.test(f.name)) return false;
      total += f.originalSize;
      if (++count > COUNT + 2 || total > TOTAL) throw new Error('Archive is too large');
      return true;
    },
  });
  const manifestPath = Object.keys(raw).find((p) => /^([^/]+\/)?manifest\.json$/.test(p));
  if (manifestPath === undefined) throw new Error('manifest.json is missing');
  const root = manifestPath.slice(0, -'manifest.json'.length);
  const files: Record<string, string> = {};
  for (const [path, data] of Object.entries(raw)) {
    if (!path.startsWith(root)) throw new Error(`File outside the package: ${path}`);
    files[path.slice(root.length)] = strFromU8(data);
  }
  const m = JSON.parse(files['manifest.json']!);
  const entry = typeof m?.entry === 'string' ? m.entry : ENTRY;
  const code = Object.hasOwn(files, entry) ? files[entry] : undefined;
  if (m?.manifest !== 1 || typeof m.name !== 'string' || !m.name.trim() || code === undefined || !/\.(js|ts)$/.test(entry)) {
    throw new Error('Not a manifest v1 package');
  }
  delete files['manifest.json'];
  delete files[entry];
  checkFiles(files);
  return {
    name: m.name.trim().slice(0, 80), code, files, ...(entry.endsWith('.ts') && { ts: true }),
    folder: typeof m.folder === 'string' ? m.folder.slice(0, 40) : undefined,
    tags: Array.isArray(m.tags) ? m.tags.filter((t: unknown) => typeof t === 'string').slice(0, 10) : undefined,
  };
}
