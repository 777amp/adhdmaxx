import { transferBridge } from './transfer-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { newId, type MiniApp } from './core';
import { disk, databaseDirectory } from './documents-native';
import { documentCall, documents, migrateFiles, namespace, review, type Change } from './documents';
import { CALL_MAX } from './limits';
import { dataCall, prepare, type Space } from './data-store';
import { inTurn } from './db';
import { sqlBridge } from './db-native';
import { shelf } from './library';
import { interrupted, nextJob, viewJob, type Job } from './jobs';
import { SESSION, keepRun, keepTiming, type Marks, type Run, type Runs, type Timing } from './report';
import { uninstall } from './install';
import { fsApply, storageApply, type Files } from './fs';
import { clearNotifications } from './notify';
import { notifier } from './system';
import type { EditorPrefs } from './editor';
import type { Grant, GrantStore } from './folders';
import { repair, type Workspace } from './workspaces';
import { clearSecrets, secretCall, type Vault } from './secrets';
import { shortcutScripts } from './shortcuts';
import { publishHeadless, publishScripts } from './shortcuts-native';
import { activityBridge } from './activity';
import { indexApps } from './spotlight';

export type Library = { apps: MiniApp[]; grid: boolean; byName?: boolean; theme?: 'light' | 'dark'; seenTests?: string; editor?: Partial<EditorPrefs>; workspaces?: Workspace[]; active?: string };

const sample: MiniApp = {
  id: 'sample',
  name: 'Counter',
  storage: true,
  code: `let n = (await host.storage.get('n')) ?? 0;
const b = document.createElement('button');
const draw = () => (b.textContent = 'Count: ' + n);
b.onclick = async () => { n++; draw(); await host.storage.set('n', n); };
draw();
document.body.append(b);
console.log('Ready');`,
};

let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next;
  return next;
}

async function read<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  return raw === null ? fallback : (JSON.parse(raw) as T);
}
const write = (key: string, v: unknown) => AsyncStorage.setItem(key, JSON.stringify(v));
const initial: Library = { apps: [sample], grid: false };

const workspace = disk && documents(disk, (key) => AsyncStorage.getItem(key));
const apps = shelf<Library>(AsyncStorage, workspace);
const library = async () => repair(await apps.read(initial));
export const load = () => serial(library);
// Workspace navigation and appearance never change installations or native indexes.
export const updateWorkspace = (change: (l: Library) => Library) =>
  serial(async () => {
    const current = await library();
    const { active, workspaces } = change(current);
    await apps.save({ ...current, active, workspaces });
    return library();
  });

/** One app with its code and files. `load` lists apps without them. */
export const loadApp = (id: string) =>
  serial(async () => {
    const found = (await library()).apps.find((a) => a.id === id);
    return found && apps.full(found);
  });
/** `full` names the apps whose code or files `change` reads or writes. */
export const update = (change: (l: Library) => Library, full: string[] = []) =>
  serial(async () => {
    const l = await library();
    const next = change(full.length ? { ...l, apps: await Promise.all(l.apps.map((a) => (full.includes(a.id) ? apps.full(a) : a))) } : l);
    await apps.save(next);
    publishScripts(next.apps);
    await headless(next.apps);
    indexApps(next.apps);
    return library();
  });

/** The background engine gets its own copy of every script allowed in Shortcuts. */
async function headless(list: Library['apps']) {
  const allowed = new Set(shortcutScripts(list).map((s) => s.id));
  const available = await Promise.all(
    list
      .filter((a) => allowed.has(a.id))
      .map(async (a) => {
        try {
          return await apps.full(a);
        } catch (e) {
          if (!workspace) throw e;
          return null;
        }
      }),
  );
  publishHeadless(available.filter((a): a is MiniApp => !!a));
}
export const publishShortcuts = () => serial(async () => headless((await library()).apps));

const downloads = new Map<string, Promise<string>>();
/** Package files are downloaded once, then work offline. Runs that ask together share one download. */
export const packageSource = (url: string) => {
  let job = downloads.get(url);
  if (!job) {
    job = fetchSource(url).finally(() => downloads.delete(url));
    downloads.set(url, job);
  }
  return job;
};
const fetchSource = async (url: string) => {
  const saved = await AsyncStorage.getItem(`pkg:${url}`);
  if (saved !== null) return saved;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Package download failed (${res.status}): ${url}`);
  const text = await res.text();
  await AsyncStorage.setItem(`pkg:${url}`, text);
  return text;
};

/** A database apart from host.sql's, so an app's own SQL cannot reach it. */
const dataDb = (app: string) => `data:${app}`;
/** Moved in this session; cleared when an app is removed. */
const ready = new Set<string>();
const rows = (app: string, space: Space, method: string, key: string, value?: unknown) =>
  inTurn(dataDb(app), async () => {
    const db = await sqlBridge!.open(dataDb(app));
    const old = `${space === 'fs' ? 'fs' : 'data'}:${app}`;
    if (!ready.has(old)) {
      await prepare(db, space, () => read<Record<string, unknown>>(old, {}));
      await AsyncStorage.removeItem(old);
      ready.add(old);
    }
    return dataCall(db, space, method, key, value);
  });

// The AsyncStorage paths remain for Expo Go and builds without SQLite.
export const storageCall = (app: string, method: string, key: string, value?: unknown) =>
  sqlBridge
    ? rows(app, 'storage', method, key, value)
    : serial(async () => {
        const { result, next } = storageApply(await read<Record<string, unknown>>(`data:${app}`, {}), method, key, value);
        if (next) await write(`data:${app}`, next);
        return result;
      });
export const fsCall = (app: string, method: string, path: string, value?: unknown) =>
  disk
    ? serial(async () => {
        await moveData(app);
        return documentCall(disk!, app, method, path, value);
      })
    : sqlBridge
      ? rows(app, 'fs', method, path, value)
      : serial(async () => {
          const { result, next } = fsApply(await read<Files>(`fs:${app}`, {}), method, path, value);
          if (next) await write(`fs:${app}`, next);
          return result;
        });
export const folderGrants: GrantStore = {
  load: (app) => serial(() => read<Grant[]>(`folders:${app}`, [])),
  change: (app, fn) => serial(async () => write(`folders:${app}`, fn(await read<Grant[]>(`folders:${app}`, [])))),
};
/** What host.run.save kept: recovery after a stopped, failed or killed run. */
export const loadState = (app: string) => serial(() => read<unknown>(`state:${app}`, null));
export const saveState = (app: string, value: unknown) =>
  serial(async () => {
    await write(`state:${app}`, value ?? null);
    return null;
  });
const readJob = (app: string) => read<Job | null>(`job:${app}`, null);
export const jobCall = (app: string, method: string, value: unknown) =>
  serial(async () => {
    if (method === 'job.get') return viewJob(await readJob(app), SESSION);
    if (method === 'job.clear') {
      await AsyncStorage.removeItem(`job:${app}`);
      return null;
    }
    if (method !== 'job.save' && method !== 'job.done') throw new Error(`Unknown method ${method}`);
    const job = nextJob(viewJob(await readJob(app), SESSION), method, value, SESSION, Date.now());
    await write(`job:${app}`, job);
    return job;
  });
/** Called when a run ends: a job it left running can be resumed by the next one. */
export const interruptJob = (app: string) =>
  serial(async () => {
    const job = await readJob(app);
    if (job?.status === 'running') await write(`job:${app}`, interrupted(job));
  });
export const clearState = (app: string) => serial(() => AsyncStorage.removeItem(`state:${app}`));
/** Device test results. They belong to one release, so an update starts clean. */
export const loadMarks = (release: string) => serial(async () => (await read<Record<string, Marks>>('testmarks', {}))[release] ?? {});
export const saveMarks = (release: string, marks: Marks) => serial(() => write('testmarks', { [release]: marks }));
const runs = async (release: string) => (await read<Record<string, Runs>>('testruns', {}))[release] ?? {};
export const loadRuns = (release: string) => serial(() => runs(release));
export const clearRuns = (release: string) => serial(() => write('testruns', { [release]: {} }));
export const addRun = (release: string, title: string, next: Run) =>
  serial(async () => {
    const all = await runs(release);
    await write('testruns', { [release]: { ...all, [title]: keepRun(all[title] ?? [], next) } });
  });
const timings = async (release: string) => (await read<Record<string, Timing[]>>('timings', {}))[release] ?? [];
export const loadTimings = (release: string) => serial(() => timings(release));
export const addTiming = (release: string, next: Timing) => serial(async () => write('timings', { [release]: keepTiming(await timings(release), next) }));
const vault: Vault = {
  get: (k) => SecureStore.getItemAsync(k),
  set: (k, v) => SecureStore.setItemAsync(k, v),
  remove: (k) => SecureStore.deleteItemAsync(k),
  names: (app) => read<string[]>(`secrets:${app}`, []),
  saveNames: (app, names) => write(`secrets:${app}`, names),
};
export const secrets = (app: string, method: string, name: string, value?: unknown) => serial(() => secretCall(vault, app, method, name, value));
export const remove = (id: string) =>
  uninstall(
    [
      () =>
        serial(async () => {
          if (!disk || !workspace) return;
          const saved = await workspace.link(id);
          if (saved) await disk('archive', saved.path, '', {});
          await disk('archive', 'user-data/' + namespace(id), '', {});
          await AsyncStorage.removeItem('documents:fs:' + id);
        }),
      () => serial(() => AsyncStorage.removeItem(`data:${id}`)),
      () => serial(() => AsyncStorage.removeItem(`fs:${id}`)),
      () => clearState(id),
      async () => transferBridge?.remove(id, null),
      async () => activityBridge?.end(id),
      () => jobCall(id, 'job.clear', null),
      async () => sqlBridge?.remove(id),
      async () => {
        ready.delete(`data:${id}`);
        ready.delete(`fs:${id}`);
        await sqlBridge?.remove(dataDb(id));
      },
      () => serial(() => AsyncStorage.removeItem(`folders:${id}`)),
      () => serial(() => clearSecrets(vault, id)),
      () => serial(() => clearNotifications(notifier, id)),
    ],
    () => update((l) => ({ ...l, apps: l.apps.filter((a) => a.id !== id) })),
  );

async function moveData(id: string) {
  if (!disk) return;
  const marker = 'documents:fs:' + id;
  if (await AsyncStorage.getItem(marker)) return;
  const path = 'user-data/' + namespace(id);
  if (sqlBridge) {
    await inTurn(dataDb(id), async () => {
      const db = await sqlBridge!.open(dataDb(id));
      await prepare(db, 'fs', () => read<Files>('fs:' + id, {}));
      const paths = (await dataCall(db, 'fs', 'fs.list', '')) as string[];
      const files: Files = Object.create(null);
      for (const key of paths) {
        const size = (await dataCall(db, 'fs', 'fs.size', key)) as number;
        let body = '';
        for (let offset = 0; offset < size; offset += CALL_MAX) body += await dataCall(db, 'fs', 'fs.read', key, { offset, length: CALL_MAX });
        files[key] = body;
      }
      await migrateFiles(disk!, path, files);
      await db.transaction(async () => {
        await db.run('DELETE FROM entries WHERE space = ?', ['fs']);
        await db.run('DELETE FROM parts', []);
      });
    });
  } else await migrateFiles(disk!, path, await read<Files>('fs:' + id, {}));
  await AsyncStorage.removeItem('fs:' + id);
  await AsyncStorage.setItem(marker, '1');
}

export const scanDocuments = () =>
  serial(async (): Promise<Change[]> => {
    if (!workspace) return [];
    await databaseDirectory();
    const l = await library();
    for (const a of l.apps) {
      if (!(await workspace.link(a.id))) {
        const full = await apps.full(a);
        const raw = await workspace.save(full);
        await AsyncStorage.setItem('src:' + a.id, raw);
      }
      await moveData(a.id);
    }
    const changes = await workspace.changes(l.apps);
    if (changes.length) await headless(l.apps);
    return changes;
  });

export const acceptDocument = (change: Change, join: (l: Library, id: string) => Library) =>
  serial(async () => {
    if (!workspace || change.missing) throw Error('Project unavailable');
    const l = await library();
    const tree = await workspace.readTree(change.path);
    if (tree[''] !== change.revision) throw Error('Files changed during review');
    const pack = review(tree, change.path);
    const old = l.apps.find((a) => a.id === change.id);
    if (change.id && !old) throw Error('Project removed');
    for (const item of l.apps) if (item.id !== change.id && (await workspace.link(item.id))?.path === change.path) throw Error('Already installed');
    const id = old?.id ?? newId();
    const prior = old && (await workspace.link(id));
    const app: MiniApp = {
      storage: false,
      ...old,
      ...pack,
      id,
      light: false,
      previous: prior?.previous,
      ts: !!pack.ts,
      kind: change.path.startsWith('scripts/') ? 'script' : (pack.kind ?? old?.kind),
      packageId: old ? old.packageId : pack.packageId,
    };
    const next = old ? { ...l, apps: l.apps.map((a) => (a.id === id ? app : a)) } : join({ ...l, apps: [...l.apps, app] }, id);
    workspace.adopting.set(id, change);
    try {
      await apps.save(next);
    } finally {
      workspace.adopting.delete(id);
    }
    publishScripts(next.apps);
    await headless(next.apps);
    indexApps(next.apps);
    return library();
  });
