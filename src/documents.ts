import { strFromU8, strToU8, zipSync } from 'fflate';
import type { MiniApp } from './core.ts';
import { checkFiles, isBinary, toBase64 } from './pack.ts';
import { inspect } from './install.ts';
import { checkPath, fsApply, type Files } from './fs.ts';
import { CALL_MAX, ENTRIES_MAX, FS_DATA_MAX } from './limits.ts';

export type WorkspaceIO = (op: string, path: string, expected: string, files: Files) => Promise<Files>;
export type Link = { path: string; revision: string; previous?: MiniApp['previous'] };
export type Change = { path: string; revision: string; id?: string; missing?: boolean };
const bytes = (s: string) => {
  const decoded = atob(s);
  const result = new Uint8Array(decoded.length);
  for (let i = 0; i < result.length; i++) result[i] = decoded.charCodeAt(i);
  return result;
};
const text = (s: string) => {
  const decoded = strFromU8(bytes(s));
  if (toBase64(strToU8(decoded)) !== s) throw Error('Invalid UTF-8');
  return decoded;
};
const encode = (s: string) => {
  const encoded = toBase64(strToU8(s));
  if (text(encoded) !== s) throw Error('Cannot save text losslessly as UTF-8');
  return encoded;
};
const equal = (a: Files, b: Files) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
export function namespace(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error('Invalid workspace ID');
  return id;
}
export function project(a: MiniApp): Files {
  const { name, folder, tags, version, sdk, requires, kind: type, packageId: id, changelog, needs, icon, tint: color } = a;
  const entry = a.ts ? 'main.ts' : 'main.js';
  checkFiles(a.files ?? {});
  return {
    ...Object.fromEntries(Object.entries(a.files ?? {}).map(([k, v]) => [k, isBinary(k) ? v : encode(v)])),
    [entry]: encode(a.code),
    'manifest.json': encode(JSON.stringify({ manifest: 1, name, entry, folder, tags, version, sdk, requires, type, id, changelog, needs, icon, color }, null, 2)),
  };
}
export function unpack(files: Files) {
  const entry = files['main.ts'] !== undefined ? 'main.ts' : 'main.js';
  if (!Object.hasOwn(files, entry)) throw Error('Missing entry file');
  const extra = Object.fromEntries(
    Object.entries(files)
      .filter(([k]) => k && k !== entry && k !== 'manifest.json')
      .map(([k, v]) => [k, isBinary(k) ? v : text(v)]),
  );
  checkFiles(extra);
  return { code: text(files[entry]!), files: extra };
}
export function review(files: Files, path = '') {
  if (!files['manifest.json'] && /^scripts\/[^/]+\.[jt]s$/.test(path)) {
    const name = path.slice(8);
    const entry = 'main.' + name.slice(-2);
    if (!Object.hasOwn(files, entry)) throw Error('Missing script');
    files = { ...files, 'manifest.json': encode(JSON.stringify({ manifest: 1, name, entry, type: 'script' })) };
  }
  const raw = Object.fromEntries(
    Object.entries(files)
      .filter(([k]) => k)
      .map(([k, v]) => [k, bytes(v)]),
  );
  const pack = inspect('project.zip', zipSync(raw)).pack;
  const source = unpack(files);
  if (pack.code !== source.code || !!pack.ts !== Object.hasOwn(files, 'main.ts') || !equal(pack.files ?? {}, source.files)) throw Error('Use main.js or main.ts as the entry');
  return pack;
}
export function documents(io: WorkspaceIO, get: (key: string) => Promise<string | null>) {
  const read = (path: string) => io('read', path, '', {});
  const link = async (id: string): Promise<Link | undefined> => {
    const raw = await get('src:' + id);
    const saved = raw && JSON.parse(raw);
    return saved?.path ? saved : undefined;
  };
  const adopting = new Map<string, Change>();
  return {
    link,
    adopting,
    readTree: read,
    async save(a: MiniApp) {
      const old = await link(a.id);
      const adopted = adopting.get(a.id);
      const path = adopted?.path ?? old?.path ?? (a.kind === 'script' ? 'scripts/' : 'mini-apps/') + namespace(a.id);
      const { '': revision = '', ...current } = await read(path);
      const next = project(a);
      if (!current['manifest.json'] && revision && /^scripts\/[^/]+\.[jt]s$/.test(path)) delete next['manifest.json'];
      if (adopted) {
        if (!revision || revision !== adopted.revision) throw Error('Project changed during review');
      } else if (!equal(current, next)) {
        if (revision !== (old?.revision ?? '')) throw Error('Files conflict at ' + path);
        const result = await io('write', path, revision, next);
        return JSON.stringify({ path, revision: result[''], previous: a.previous });
      }
      return JSON.stringify({ path, revision, previous: a.previous });
    },
    async read(raw: string) {
      const saved = JSON.parse(raw);
      if (!saved.path) return saved;
      const files = await read(saved.path);
      if (!files[''] || files[''] !== saved.revision) throw Error('Review the change in Workspace before opening ' + saved.path);
      return { ...unpack(files), previous: saved.previous };
    },
    async changes(apps: MiniApp[]) {
      const paths = new Set(Object.keys(await io('list', '', '', {})));
      const changes: Change[] = [];
      const missing: Change[] = [];
      for (const a of apps) {
        const saved = await link(a.id);
        if (!saved) continue;
        if (!paths.delete(saved.path)) {
          missing.push({ ...saved, id: a.id, missing: true });
          continue;
        }
        const revision = (await read(saved.path))[''];
        if (!revision) missing.push({ ...saved, id: a.id, missing: true });
        else if (revision !== saved.revision) changes.push({ path: saved.path, revision, id: a.id });
      }
      const discovered: Change[] = [];
      const counts = new Map<string, number>();
      for (const path of paths) {
        const revision = (await read(path))[''];
        if (!revision) continue;
        discovered.push({ path, revision });
        counts.set(revision, (counts.get(revision) ?? 0) + 1);
      }
      for (const { path, revision } of discovered) {
        const matches = counts.get(revision) === 1 ? missing.filter((c) => c.revision === revision) : [];
        const moved = matches.length === 1 ? missing.splice(missing.indexOf(matches[0]!), 1)[0] : undefined;
        changes.push({ path, revision, id: moved?.id });
      }
      return [...changes, ...missing];
    },
  };
}
export async function migrateFiles(io: WorkspaceIO, path: string, files: Files) {
  const { '': revision, ...current } = await io('read', path, '', {});
  const encoded = Object.fromEntries(
    Object.entries(files).map(([k, v]) => {
      checkPath(k);
      return [k, encode(v)];
    }),
  );
  if (revision) {
    if (Object.keys(files).length && !equal(current, encoded)) throw Error('Migration conflict at ' + path);
  } else await io('write', path, '', encoded);
}
export async function documentCall(io: WorkspaceIO, app: string, method: string, path: string, value?: unknown) {
  const root = 'user-data/' + namespace(app);
  const { '': revision = '', ...raw } = await io('read', root, '', {});
  const files = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => {
      checkPath(k);
      return [k, text(v)];
    }),
  );
  if (method === 'fs.read' && value == null && (files[path]?.length ?? 0) > CALL_MAX) throw Error('Read in pieces');
  const { result, next } = fsApply(files, method, path, value, { count: ENTRIES_MAX, size: FS_DATA_MAX });
  if (next) {
    if (!Object.hasOwn(next, path)) delete raw[path];
    await io('write', root, revision, Object.hasOwn(next, path) ? { ...raw, [path]: encode(next[path]!) } : raw);
  }
  return result;
}
