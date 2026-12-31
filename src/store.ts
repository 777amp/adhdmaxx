import { transferBridge } from './transfer-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { MiniApp } from './core';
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

const apps = shelf<Library>(AsyncStorage);
const library = async () => repair(await apps.read(initial));
export const load = () => serial(library);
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
  publishHeadless(await Promise.all(list.filter((a) => allowed.has(a.id)).map((a) => apps.full(a))));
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
  sqlBridge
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
