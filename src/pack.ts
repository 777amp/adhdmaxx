import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { packageMeta, type MiniApp } from './core.ts';
import { checksums, verify } from './integrity.ts';
import { ASSET_MAX, FILE_COUNT_MAX as COUNT, mb, UNPACKED_MAX as TOTAL, ZIP_MAX } from './limits.ts';
import { grantKeys } from './permissions.ts';

export const ENTRY = 'main.js';
export { ASSET_MAX, ZIP_MAX };
export const isBinary = (path: string) => /\.(wasm|glb)$/i.test(path);
const kindOf = (path: string) => (isBinary(path) ? path.slice(path.lastIndexOf('.') + 1).toLowerCase() : 'text');
export type Pack = {
  name: string;
  code: string;
  files: Record<string, string>;
  folder?: string;
  tags?: string[];
  ts?: boolean;
  version?: string;
  sdk?: number;
  requires?: Record<string, number>;
  packageId?: string;
  changelog?: string;
  needs?: string[];
  kind?: 'script' | 'app';
};

export function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const binarySize = (text: string) => (text.length / 4) * 3 - (text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0);

/** UTF-8 only: a lossy decode would silently change the file. */
export function decodeText(path: string, bytes: Uint8Array): string {
  const body = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? bytes.subarray(3) : bytes;
  const text = strFromU8(body);
  const back = strToU8(text);
  if (text.includes('\0') || back.length !== body.length || back.some((b, i) => b !== body[i])) {
    throw new Error(`Not a UTF-8 text file: ${path}. Save it as UTF-8 and import again.`);
  }
  return text;
}

/** A glTF 2.0 binary that needs nothing outside itself, so it loads offline. */
function checkGlb(path: string, bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const word = (at: number) => view.getUint32(at, true);
  const bad = new Error(`Not a glTF 2.0 binary (.glb): ${path}`);
  // "glTF", version 2, the whole length, then a JSON chunk.
  if (bytes.length < 20 || word(0) !== 0x46546c67 || word(4) !== 2 || word(8) !== bytes.length || word(16) !== 0x4e4f534a || 20 + word(12) > bytes.length) throw bad;
  let json: { buffers?: { uri?: unknown }[]; images?: { uri?: unknown }[] };
  try {
    json = JSON.parse(strFromU8(bytes.subarray(20, 20 + word(12))));
  } catch {
    throw bad;
  }
  if ([...(json?.buffers ?? []), ...(json?.images ?? [])].some((x) => typeof x?.uri === 'string' && !x.uri.startsWith('data:')))
    throw new Error(`${path} points at other files. Export it as a single self-contained .glb.`);
}

function encodeAsset(path: string, bytes: Uint8Array): string {
  if (!isBinary(path)) return decodeText(path, bytes);
  if (kindOf(path) === 'glb') checkGlb(path, bytes);
  else if (String.fromCharCode(...bytes.subarray(0, 8)) !== '\0asm\x01\0\0\0') throw new Error(`Not a WebAssembly module: ${path}`);
  return toBase64(bytes);
}

/** Relative .js/.ts/.json/.html/.css/.wasm/.glb paths only: no traversal, no reserved names. */
export function checkFiles(files: Record<string, string>) {
  const all = Object.entries(files);
  if (all.length > COUNT) throw new Error(`Too many files (limit ${COUNT})`);
  if (all.reduce((n, [p, t]) => n + (isBinary(p) ? binarySize(t) : strToU8(t).length), 0) > TOTAL) throw new Error(`Files are too large (limit ${mb(TOTAL)} in total)`);
  for (const [path, text] of all) {
    if (path === ENTRY || path === 'main.ts' || path === 'manifest.json') throw new Error(`File not allowed: ${path} is a reserved name`);
    if (!/^[\w .-]+(\/[\w .-]+)*\.(js|ts|jsx|tsx|json|html|css|wasm|glb)$/i.test(path) || path.split('/').some((s) => /^\.+$/.test(s))) {
      throw new Error(`File not allowed: ${path}. Use .js, .ts, .jsx, .tsx, .json, .html, .css, .wasm or .glb, with only letters, digits, spaces, _ . - in names.`);
    }
    if (text.includes('\0')) throw new Error(`Not a text file: ${path}`);
  }
}

export function zipApp(
  app: Omit<Pack, 'files'> & { files?: Pack['files']; icon?: string; tint?: string } & Partial<
      Pick<MiniApp, 'storage' | 'secrets' | 'clipboard' | 'photos' | 'notify' | 'location' | 'folders' | 'bluetooth' | 'lan' | 'launcher' | 'scripts' | 'hosts'>
    >,
): Uint8Array {
  const { name, code, files = {}, folder, tags, ts, version, sdk, requires, packageId, changelog, needs, icon, tint, kind } = app;
  // An app written here has no manifest list yet: what it was granted is what it asks for.
  const asks = needs?.length ? needs : grantKeys(app);
  checkFiles(files);
  const entry = ts ? 'main.ts' : ENTRY;
  const all = {
    ...files,
    'manifest.json': JSON.stringify({ manifest: 1, name, entry, folder, tags, version, sdk, requires, type: kind, id: packageId, changelog, needs: asks.length ? asks : undefined, icon, color: tint }),
    [entry]: code,
  };
  const bytes = Object.fromEntries(Object.entries(all).map(([p, t]) => [p, isBinary(p) ? fromBase64(t) : strToU8(t)]));
  const { 'manifest.json': manifest, ...content } = bytes;
  bytes['manifest.json'] = strToU8(JSON.stringify({ ...JSON.parse(strFromU8(manifest!)), integrity: checksums(content) }));
  // Never write a package that import would refuse.
  if (Object.values(bytes).reduce((n, b) => n + b.length, 0) > TOTAL) throw new Error(`App is too large to export (limit ${mb(TOTAL)} unpacked)`);
  return zipSync(bytes);
}

/** By content as well as name: a ZIP must never be read as text. */
export const isZip = (name: string, bytes: Uint8Array) => /\.zip$/i.test(name) || (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4);

function unzip(bytes: Uint8Array): Record<string, Uint8Array> {
  let count = 0,
    total = 0,
    limit = '';
  const sizes = new Map<string, number>();
  try {
    const raw = unzipSync(bytes, {
      // Sizes are checked before inflating. Methods other than stored and deflate throw.
      filter: (f) => {
        if (f.name.endsWith('/') || /(^|\/)(__MACOSX\/|\.DS_Store$)/.test(f.name)) return false;
        total += f.originalSize;
        if (++count > COUNT + 2 || total > TOTAL) {
          limit = `Archive is too large (limit ${COUNT} files, ${mb(TOTAL)} unpacked)`;
          throw new Error(limit);
        }
        sizes.set(f.name, f.originalSize);
        return true;
      },
    });
    // fflate has no CRC check; a size mismatch still catches truncated or encrypted entries.
    if ([...sizes].some(([p, n]) => raw[p]?.length !== n)) throw new Error('entry size mismatch');
    return raw;
  } catch (e) {
    if (limit) throw new Error(limit);
    throw new Error(`Not a valid ZIP archive (${e instanceof Error ? e.message : String(e)}). Compress the folder again without a password.`);
  }
}

export const parseZip = (bytes: Uint8Array): Pack => readPackage(bytes).pack;

/** The entry is installed at the root, so a path relative to its old folder would fail at run time. */
function checkEntryImports(entry: string, code: string, files: Record<string, string>) {
  const folder = entry.split('/').slice(0, -1);
  if (!folder.length) return;
  const found = (parts: string[], request: string) => {
    const at = [...parts];
    for (const s of request.split('/')) if (s === '..') at.pop();
    else if (s && s !== '.') at.push(s);
    const base = at.join('/');
    return ['', '.ts', '.js', '.tsx', '.jsx', '.json', '/index.ts', '/index.js', '/index.tsx', '/index.jsx'].map((x) => base + x).find((p) => Object.hasOwn(files, p));
  };
  for (const [, , request] of code.matchAll(/(?:\brequire\s*\(\s*|\bfrom\s+|\bimport\s*\(\s*|^\s*import\s+)(['"])(\.{1,2}\/[^'"\n]*)\1/gm)) {
    const meant = found(folder, request!);
    if (meant && !found([], request!)) throw new Error(`${entry} imports '${request}', but the entry is installed at the top of the project. Write './${meant}' instead, or move the entry to the top.`);
  }
}

export function readPackage(bytes: Uint8Array): { pack: Pack; verified: boolean } {
  if (bytes.length > ZIP_MAX) throw new Error(`File is too large (ZIP limit ${mb(ZIP_MAX)})`);
  const raw = unzip(bytes);
  // The root manifest wins over a user file such as data/manifest.json.
  const manifestPath = Object.hasOwn(raw, 'manifest.json') ? 'manifest.json' : Object.keys(raw).find((p) => /^[^/]+\/manifest\.json$/.test(p));
  if (manifestPath === undefined) {
    throw new Error('manifest.json is missing. Add {"manifest":1,"name":"My app","entry":"main.ts"} at the top of the project.');
  }
  const root = manifestPath.slice(0, -'manifest.json'.length);
  const files: Record<string, string> = {};
  for (const [path, data] of Object.entries(raw)) {
    if (!path.startsWith(root)) throw new Error(`File outside the package: ${path}`);
    const name = path.slice(root.length);
    files[name] = encodeAsset(name, data);
  }
  let m: any;
  try {
    m = JSON.parse(files['manifest.json']!);
  } catch {
    throw new Error('manifest.json is not valid JSON');
  }
  const entry: string = typeof m?.entry === 'string' ? m.entry : Object.hasOwn(files, ENTRY) ? ENTRY : 'main.ts';
  if (m?.manifest !== 1 || typeof m.name !== 'string' || !m.name.trim()) {
    throw new Error('Not a manifest v1 package: manifest.json needs "manifest": 1 and a "name"');
  }
  const code = Object.hasOwn(files, entry) ? files[entry] : undefined;
  if (code === undefined || !/\.[jt]sx?$/i.test(entry)) throw new Error(`Entry file not found or not .js/.ts: ${entry}`);
  const content = Object.fromEntries(Object.entries(raw).map(([p, data]) => [p.slice(root.length), data]));
  delete content['manifest.json'];
  const verified = verify(m.integrity, content);
  delete files['manifest.json'];
  delete files[entry];
  checkFiles(files);
  checkEntryImports(entry, code, files);
  return {
    verified,
    pack: {
      name: m.name.trim().slice(0, 80),
      code,
      files,
      ...packageMeta(m),
      ...(/\.tsx?$/i.test(entry) && { ts: true }),
      folder: typeof m.folder === 'string' ? m.folder.slice(0, 40) : undefined,
      tags: Array.isArray(m.tags) ? m.tags.filter((t: unknown) => typeof t === 'string').slice(0, 10) : undefined,
    },
  };
}

export type Asset = { kind: 'app'; pack: Pack } | { kind: 'main'; code: string; ts: boolean } | { kind: 'file'; path: string; text: string };

/** What the editor's "Import file" does with a picked file. */
export function readAsset(name: string, bytes: Uint8Array): Asset {
  if (isZip(name, bytes)) return { kind: 'app', pack: parseZip(bytes) };
  if (bytes.length > ASSET_MAX) throw new Error(`File is too large (limit ${mb(ASSET_MAX)})`);
  const main = /^main\.(js|ts)$/i.exec(name);
  if (main) return { kind: 'main', code: decodeText(name, bytes), ts: main[1]!.toLowerCase() === 'ts' };
  return { kind: 'file', path: name, text: encodeAsset(name, bytes) };
}

/** A free JavaScript name for a loaded .wasm module: "2024.wasm" becomes "wasm_2024_wasm". */
export function wasmName(path: string, code: string): string {
  const clean = path.replace(/\W/g, '_');
  const base = /^\d/.test(clean) ? `wasm_${clean}` : clean;
  let name = base;
  for (let n = 2; new RegExp(`\\b${name}\\b`).test(code); n++) name = `${base}_${n}`;
  return name;
}

export type Entry = { path: string; name: string; depth: number; folder: boolean };

/** Search shows every folder open, so a tap then always collapses. */
export const toggleCollapsed = (collapsed: string[], path: string, searching: boolean) =>
  !collapsed.includes(path) ? [...collapsed, path] : searching ? collapsed : collapsed.filter((x) => x !== path);

/** Paths as rows: folders first, each above its contents. */
export function fileTree(paths: string[]): Entry[] {
  const rows: Entry[] = [];
  const walk = (prefix: string, depth: number) => {
    const inside = paths.filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length));
    const folders = [...new Set(inside.filter((p) => p.includes('/')).map((p) => p.split('/')[0]!))].sort();
    for (const name of folders) {
      rows.push({ path: `${prefix}${name}/`, name, depth, folder: true });
      walk(`${prefix}${name}/`, depth + 1);
    }
    for (const name of inside.filter((p) => !p.includes('/')).sort()) rows.push({ path: `${prefix}${name}`, name, depth, folder: false });
  };
  walk('', 0);
  return rows;
}

export function renameFile(files: Record<string, string>, from: string, to: string): Record<string, string> {
  if (to === from) return files;
  if (Object.hasOwn(files, to)) throw new Error('That file already exists');
  if (kindOf(from) !== kindOf(to)) throw new Error('A .wasm or .glb file keeps its type, and text cannot become one');
  const next = Object.fromEntries(Object.entries(files).map(([p, t]) => [p === from ? to : p, t]));
  checkFiles(next);
  return next;
}

/** "a/b.js" becomes "a/b copy.js", then "a/b copy 2.js". */
export function copyFile(files: Record<string, string>, path: string): { files: Record<string, string>; path: string } {
  const dot = path.lastIndexOf('.');
  const name = (n: number) => `${path.slice(0, dot)} copy${n > 1 ? ` ${n}` : ''}${path.slice(dot)}`;
  let n = 1;
  while (Object.hasOwn(files, name(n))) n++;
  const next = { ...files, [name(n)]: files[path]! };
  checkFiles(next);
  return { files: next, path: name(n) };
}

/** Copies "a/b/" and everything in it to "a/b copy/". */
export function copyFolder(files: Record<string, string>, folder: string): Record<string, string> {
  const base = folder.slice(0, -1);
  const name = (n: number) => `${base} copy${n > 1 ? ` ${n}` : ''}/`;
  const paths = Object.keys(files);
  let n = 1;
  while (paths.some((p) => p.startsWith(name(n)))) n++;
  const next = { ...files };
  for (const p of paths) if (p.startsWith(folder)) next[name(n) + p.slice(folder.length)] = files[p]!;
  checkFiles(next);
  return next;
}
