/** What a mini-app has been granted, and how to take it back. */
import type { MiniApp } from './core';

export const PERMISSIONS = [
  { key: 'storage', label: 'Storage' },
  { key: 'secrets', label: 'Secrets' },
  { key: 'clipboard', label: 'Clipboard' },
  { key: 'photos', label: 'Camera and photos' },
  { key: 'notify', label: 'Notifications' },
  { key: 'location', label: 'Location' },
  { key: 'launcher', label: 'Launcher' },
  { key: 'hosts', label: 'Network' },
] as const;
export type Permission = (typeof PERMISSIONS)[number]['key'];

export const granted = (app: MiniApp) => PERMISSIONS.filter(({ key }) => (key === 'hosts' ? !!app.hosts?.length : !!app[key]));

export const revoke = (app: MiniApp, keys: readonly Permission[]): MiniApp => {
  const next = { ...app };
  for (const key of keys) {
    if (key === 'hosts') next.hosts = [];
    else next[key] = false;
  }
  return next;
};
