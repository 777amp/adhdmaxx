import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { QUOTA, type MiniApp } from './core';
import { fsApply, type Files } from './fs';
import { clearNotifications } from './notify';
import { notifier } from './system';
import type { EditorPrefs } from './editor';
import { repair, type Workspace } from './workspaces';
import { clearSecrets, secretCall, type Vault } from './secrets';

export type Library = { apps: MiniApp[]; grid: boolean; byName?: boolean; theme?: 'light' | 'dark'; seenTests?: string; editor?: Partial<EditorPrefs>; workspaces?: Workspace[]; active?: string };

const sample: MiniApp = {
  id: 'sample', name: 'Counter', storage: true,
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

const library = async () => repair(await read('library', initial));
export const load = () => serial(library);
export const update = (change: (l: Library) => Library) =>
  serial(async () => {
    const next = change(await library());
    await write('library', next);
    return next;
  });

/** Package files are downloaded once, then work offline. */
export const packageSource = async (url: string) => {
  const saved = await AsyncStorage.getItem(`pkg:${url}`);
  if (saved !== null) return saved;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Package download failed (${res.status}): ${url}`);
  const text = await res.text();
  await AsyncStorage.setItem(`pkg:${url}`, text);
  return text;
};

export const getData = (app: string, key: string) =>
  serial(async () => {
    const data = await read<Record<string, unknown>>(`data:${app}`, {});
    return Object.hasOwn(data, key) ? data[key] : null;
  });
export const setData = (app: string, key: string, value: unknown) =>
  serial(async () => {
    const data = await read<Record<string, unknown>>(`data:${app}`, {});
    const next = { ...data, [key]: value };
    if (JSON.stringify(next).length > QUOTA) throw new Error('Storage quota exceeded');
    await write(`data:${app}`, next);
  });
export const fsCall = (app: string, method: string, path: string, value?: unknown) =>
  serial(async () => {
    const { result, next } = fsApply(await read<Files>(`fs:${app}`, {}), method, path, value);
    if (next) await write(`fs:${app}`, next);
    return result;
  });
const vault: Vault = {
  get: (k) => SecureStore.getItemAsync(k),
  set: (k, v) => SecureStore.setItemAsync(k, v),
  remove: (k) => SecureStore.deleteItemAsync(k),
  names: (app) => read<string[]>(`secrets:${app}`, []),
  saveNames: (app, names) => write(`secrets:${app}`, names),
};
export const secrets = (app: string, method: string, name: string, value?: unknown) =>
  serial(() => secretCall(vault, app, method, name, value));
export const remove = async (id: string) => {
  await update((l) => ({ ...l, apps: l.apps.filter((a) => a.id !== id) }));
  await serial(() => AsyncStorage.removeItem(`data:${id}`));
  await serial(() => AsyncStorage.removeItem(`fs:${id}`));
  await serial(() => clearSecrets(vault, id));
  await serial(() => clearNotifications(notifier, id));
};
