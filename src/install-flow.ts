import { router } from 'expo-router';
import { newId, type MiniApp } from './core';
import { findInstalled, installInto, type Inspection } from './install';
import { load, loadApp, update, type Library } from './store';

export type Installed = { library: Library; app: MiniApp };
type Join = (l: Library, id: string) => Library;
type Job = Inspection & { installed?: MiniApp; join: Join; done: (result: Installed | null) => void };

let job: Job | undefined;
export const pendingInstall = () => job;

export async function commit({ pack }: Inspection, choice: 'update' | 'new', join: Join, allowed?: string[]): Promise<Installed> {
  let id = '';
  const old = choice === 'update' ? findInstalled((await load()).apps, pack) : undefined;
  const library = await update((l) => {
    const next = installInto(l.apps, pack, choice, newId(), allowed);
    id = next.id;
    return choice === 'update' ? { ...l, apps: next.apps } : join({ ...l, apps: next.apps }, id);
  }, old ? [old.id] : []);
  return { library, app: (await loadApp(id))! };
}

/** Reviews on the install screen, then installs or updates. Null when cancelled. `join` adds a new app to the open workspace. */
export async function installPicked(inspection: Inspection, join: Join = (l) => l): Promise<Installed | null> {
  const installed = findInstalled((await load()).apps, inspection.pack);
  // Plain scripts stay editable drafts: no prompt.
  if (!installed && !inspection.summary) return commit(inspection, 'new', join);
  return new Promise((done) => {
    job?.done(null);
    job = { ...inspection, installed, join, done };
    router.push('/install');
  });
}
