/** What a mini-app has been granted, and how to take it back. */
import type { MiniApp } from './core';
import { HostError } from './errors.ts';

export const PERMISSIONS = [
  { key: 'storage', label: 'Storage' },
  { key: 'secrets', label: 'Secrets' },
  { key: 'clipboard', label: 'Clipboard' },
  { key: 'photos', label: 'Camera and photos' },
  { key: 'notify', label: 'Notifications' },
  { key: 'location', label: 'Location' },
  { key: 'folders', label: 'Folders' },
  { key: 'bluetooth', label: 'Bluetooth' },
  { key: 'lan', label: 'Local network' },
  { key: 'launcher', label: 'Launcher' },
  { key: 'scripts', label: 'Run scripts' },
  { key: 'hosts', label: 'Listed hosts (not enforced)' },
] as const;
export type Permission = (typeof PERMISSIONS)[number]['key'];

export const granted = (app: MiniApp) => PERMISSIONS.filter(({ key }) => (key === 'hosts' ? !!app.hosts?.length : !!app[key]));

/** Grants as manifest `needs` names: "storage", "net:host". */
export const grantKeys = (app: Partial<Pick<MiniApp, (typeof PERMISSIONS)[number]['key']>>): string[] => [
  ...PERMISSIONS.flatMap(({ key }) => (key !== 'hosts' && app[key] ? [key] : [])),
  ...(app.hosts ?? []).map((h) => `net:${h}`),
];

/** Sets exactly these grants. */
export const withGrants = (app: MiniApp, keys: readonly string[]): MiniApp => ({
  ...app,
  ...(Object.fromEntries(PERMISSIONS.filter((p) => p.key !== 'hosts').map((p) => [p.key, keys.includes(p.key)])) as Pick<MiniApp, 'storage'>),
  hosts: keys.filter((k) => k.startsWith('net:')).map((k) => k.slice(4)),
});

export const needLabel = (need: string) => (need.startsWith('net:') ? need.slice(4) : (PERMISSIONS.find((p) => p.key === need)?.label ?? need));

/** What a release stops asking for. */
export const dropped = (from: readonly string[] = [], to: readonly string[] = []) => from.filter((n) => !to.includes(n));

export const revoke = (app: MiniApp, keys: readonly Permission[]): MiniApp => {
  const next = { ...app };
  for (const key of keys) {
    if (key === 'hosts') next.hosts = [];
    else next[key] = false;
  }
  return next;
};

/** Throws unless a running mini-app may ask the user for this grant. */
export function requestable(app: Pick<MiniApp, 'needs'>, name: string): void {
  if (!/^(storage|secrets|clipboard|photos|notify|location|folders|bluetooth|lan|launcher|scripts|net:[a-z0-9.-]{1,80})$/.test(name)) throw new HostError('invalid', `Unknown permission: ${name.slice(0, 80)}`);
  if (app.needs?.length && !app.needs.includes(name)) throw new HostError('permission', `${name} is not listed in the manifest needs`);
}
