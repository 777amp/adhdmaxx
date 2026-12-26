import { newId, type MiniApp } from './core';
import { findInstalled, updateApp, updateSummary, type Inspection } from './install';
import { load, update, type Library } from './store';
import { chooseUpdate, confirmInstall } from './ui';

/** Asks, then installs or updates. Null when cancelled. `join` adds a new app to the open workspace. */
export async function installPicked({ pack, summary }: Inspection, join: (l: Library, id: string) => Library = (l) => l): Promise<{ library: Library; app: MiniApp } | null> {
  const installed = findInstalled((await load()).apps, pack);
  let choice: 'update' | 'new' = 'new';
  if (installed) {
    const picked = await chooseUpdate(installed.name, updateSummary(installed, pack, summary!));
    if (!picked) return null;
    choice = picked;
  } else if (summary && !(await confirmInstall(pack.name, summary))) return null;
  const id = choice === 'update' ? installed!.id : newId();
  // A separate copy drops the identity, so later updates go to the original.
  const fresh = installed ? { ...pack, name: `${pack.name} copy`, packageId: undefined } : pack;
  const library = await update((l) =>
    choice === 'update' ? { ...l, apps: l.apps.map((a) => (a.id === id ? updateApp(a, pack) : a)) } : join({ ...l, apps: [...l.apps, { ...fresh, id, storage: false }] }, id),
  );
  return { library, app: library.apps.find((a) => a.id === id)! };
}
