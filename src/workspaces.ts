import type { MiniApp } from './core';

export const LAYOUTS = { list: 'List', grid: 'Grid', compact: 'Compact grid', dashboard: 'Dashboard' } as const;
export const ACCENTS = { blue: 'Blue', purple: 'Purple', pink: 'Pink', orange: 'Orange', green: 'Green' } as const;
export type Layout = keyof typeof LAYOUTS;
export type Accent = keyof typeof ACCENTS;
/** `apps` is the collection; Home has none and shows everything. `wide` marks full-width dashboard tiles. */
export type Workspace = { id: string; name: string; apps?: string[]; order?: string[]; wide?: string[]; layout?: Layout; byName?: boolean; accent?: Accent };
type Stored = { workspaces?: Workspace[]; active?: string; grid?: boolean; byName?: boolean };

export const HOME = 'home';
export const LIMIT = 12;

/** Home first. Until it is edited, Home follows the older grid and sort settings. */
export function workspaces(lib: Stored): Workspace[] {
  const saved = lib.workspaces ?? [];
  const home = saved.find((w) => w.id === HOME) ?? { id: HOME, name: 'Home', layout: lib.grid ? 'grid' : 'list', byName: !!lib.byName };
  return [home, ...saved.filter((w) => w.id !== HOME)];
}

export const activeWorkspace = (lib: Stored) => workspaces(lib).find((w) => w.id === lib.active) ?? workspaces(lib)[0]!;

/** Adds or replaces one workspace. */
export function saveWorkspace<T extends Stored>(lib: T, next: Workspace): T {
  if (!next.name.trim()) throw new Error('A workspace needs a name');
  const all = workspaces(lib);
  const found = all.some((w) => w.id === next.id);
  if (!found && all.length >= LIMIT) throw new Error(`Too many workspaces (limit ${LIMIT})`);
  return { ...lib, workspaces: found ? all.map((w) => (w.id === next.id ? next : w)) : [...all, next] };
}

/** Removes a workspace, never its apps. Home stays. */
export function removeWorkspace<T extends Stored>(lib: T, id: string): T {
  if (id === HOME) return lib;
  return { ...lib, workspaces: workspaces(lib).filter((w) => w.id !== id), active: lib.active === id ? HOME : lib.active };
}

export const members = (apps: MiniApp[], w: Workspace) => (w.apps ? apps.filter((a) => w.apps!.includes(a.id)) : apps);

/** Pinned first, then by name or by the chosen order; apps without a place go last. */
export function arrange(apps: MiniApp[], w: Workspace): MiniApp[] {
  const at = (a: MiniApp) => { const i = w.order?.indexOf(a.id) ?? -1; return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
  return [...apps].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (w.byName ? a.name.localeCompare(b.name) : at(a) - at(b)));
}

/** The order after moving one app a step. It cannot cross between pinned and unpinned. */
export function moved(shown: MiniApp[], id: string, step: 1 | -1): string[] {
  const ids = shown.map((a) => a.id);
  const i = ids.indexOf(id), j = i + step;
  if (i >= 0 && shown[j] && !!shown[j]!.pinned === !!shown[i]!.pinned) [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  return ids;
}

/** Rows of the launcher. A wide app takes a whole row. */
export function rows<T extends { id: string }>(apps: T[], columns: number, wide: string[] = []): T[][] {
  const out: T[][] = [];
  let open: T[] | undefined;
  for (const a of apps) {
    if (wide.includes(a.id)) { out.push([a]); open = undefined; }
    else if (open && open.length < columns) open.push(a);
    else out.push((open = [a]));
  }
  return out;
}
