import type { MiniApp } from './core';

export const LAYOUTS = { grid: 'Launcher', grouped: 'Grouped', list: 'List', dense: 'Compact', classic: 'Classic', compact: 'Compact grid', dashboard: 'Wide tiles' } as const;
export const ACCENTS = { blue: 'Blue', purple: 'Purple', pink: 'Pink', orange: 'Orange', green: 'Green', red: 'Red', teal: 'Teal', indigo: 'Indigo', gray: 'Gray' } as const;
export const SYMBOLS = [
  'curlybraces',
  'house.fill',
  'star.fill',
  'heart.fill',
  'bolt.fill',
  'flame.fill',
  'leaf.fill',
  'gamecontroller.fill',
  'music.note',
  'camera.fill',
  'book.fill',
  'briefcase.fill',
  'cart.fill',
  'dollarsign',
  'checklist',
  'calendar',
  'clock.fill',
  'bell.fill',
  'wrench.and.screwdriver.fill',
  'paintbrush.fill',
  'globe',
  'brain.head.profile',
  'dumbbell.fill',
  'fork.knife',
];
export const ICON_SIZES = { small: 'Small', medium: 'Medium', large: 'Large' } as const;
export type Layout = keyof typeof LAYOUTS;
export type Accent = keyof typeof ACCENTS;
/** `apps` is the collection; Home has none and shows everything. `wide` marks full-width dashboard tiles. */
export const SECTIONS = { apps: 'Apps', scripts: 'Scripts' } as const;
export type SectionKey = keyof typeof SECTIONS;
export type ViewPrefs = {
  /** Configured views snapshot defaults; imported partial views inherit absent fields. */
  snapshot?: true;
  layout?: Layout;
  order?: string[];
  byName?: boolean;
  iconSize?: 'small' | 'large';
  hideNames?: boolean;
  shape?: 'circle';
  density?: 'roomy' | 'tight';
  favorites?: string[];
  recent?: string[];
};
export type Workspace = {
  views?: Partial<Record<SectionKey, ViewPrefs>>;
  lastSection?: SectionKey;
  id: string;
  name: string;
  apps?: string[];
  order?: string[];
  wide?: string[];
  layout?: Layout;
  byName?: boolean;
  accent?: Accent;
  icon?: string;
  shape?: 'circle';
  hideNames?: boolean;
  /** Grid tiles only. Medium is stored as absent. */
  iconSize?: 'small' | 'large';
  background?: string;
};
export function sectionView(w: Workspace, key: SectionKey): Workspace & ViewPrefs {
  const v = w.views?.[key];
  const defaults = v?.snapshot ? { order: v.order, byName: v.byName, iconSize: v.iconSize, hideNames: v.hideNames, shape: v.shape } : {};
  return { ...w, ...defaults, ...v, layout: v?.layout ?? w.layout ?? 'grid' };
}
export function configure(w: Workspace, key: SectionKey, patch: Partial<ViewPrefs>): Workspace {
  const { layout, order, byName, iconSize, hideNames, shape, density, favorites, recent } = sectionView(w, key);
  return { ...w, views: { ...w.views, [key]: { layout, order, byName, iconSize, hideNames, shape, density, favorites, recent, ...patch, snapshot: true } } };
}
type Scope = { id?: string; section: SectionKey };
/** What transient launcher state to drop: selection and editing on a section change, tags and filters too on a workspace change. */
export const transientReset = (was: Scope, now: Scope) => (was.id !== now.id ? 'all' : was.section !== now.section ? 'selection' : 'none');
export function inSection(app: { kind?: string }, key: SectionKey) {
  return (app.kind === 'script') === (key === 'scripts');
}
type Stored = { workspaces?: Workspace[]; active?: string; grid?: boolean; byName?: boolean };

export const HOME = 'home';
export const LIMIT = 12;

/** Home first. Until it is edited, Home follows the older grid and sort settings. */
export function workspaces(lib: Stored): Workspace[] {
  const saved = lib.workspaces ?? [];
  const home = saved.find((w) => w.id === HOME) ?? { id: HOME, name: 'Home', layout: 'grid', byName: !!lib.byName };
  return [home, ...saved.filter((w) => w.id !== HOME)];
}

export const activeWorkspace = (lib: Stored) => workspaces(lib).find((w) => w.id === lib.active) ?? workspaces(lib)[0]!;

/** Home is stored only once edited, so until then it keeps following the older settings. */
const untouchedHome = (lib: Stored, changed: string) => changed !== HOME && !lib.workspaces?.some((w) => w.id === HOME);

/** Adds or replaces one workspace. */
export function saveWorkspace<T extends Stored>(lib: T, next: Workspace): T {
  if (!next.name.trim()) throw new Error('A workspace needs a name');
  const all = workspaces(lib);
  const found = all.some((w) => w.id === next.id);
  if (!found && all.length >= LIMIT) throw new Error(`Too many workspaces (limit ${LIMIT})`);
  const saved = found ? all.map((w) => (w.id === next.id ? next : w)) : [...all, next];
  return { ...lib, workspaces: untouchedHome(lib, next.id) ? saved.filter((w) => w.id !== HOME) : saved };
}

/** Removes a workspace, never its apps. Home stays. */
export function removeWorkspace<T extends Stored>(lib: T, id: string): T {
  if (id === HOME) return lib;
  return { ...lib, workspaces: workspaces(lib).filter((w) => w.id !== id && !(untouchedHome(lib, id) && w.id === HOME)), active: lib.active === id ? HOME : lib.active };
}

export function members(apps: MiniApp[], w: Workspace) {
  if (!w.apps) return apps;
  const ids = new Set(w.apps);
  return apps.filter((a) => ids.has(a.id));
}

/** Ignore delayed batch actions from a different workspace or section. */
export function scopedSelection(lib: Stored & { apps: MiniApp[] }, scope: Scope, ids: ReadonlySet<string>) {
  const current = activeWorkspace(lib);
  const currentSection = current.lastSection === 'scripts' ? 'scripts' : 'apps';
  if (current.id !== scope.id || currentSection !== scope.section) return new Set<string>();
  return new Set(members(lib.apps, current).filter((a) => inSection(a, scope.section) && ids.has(a.id)).map((a) => a.id));
}

export const setMember = (list: string[], id: string, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));

/** Pinned first, then by name or by the chosen order; apps without a place go last. */
export function arrange(apps: MiniApp[], w: Workspace): MiniApp[] {
  const rank = new Map(w.order?.map((id, i) => [id, i]));
  const at = (a: MiniApp) => rank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
  return [...apps].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (w.byName ? a.name.localeCompare(b.name) : at(a) - at(b)));
}

/** Rows of the launcher. A wide app takes a whole row. */
export function rows<T extends { id: string }>(apps: T[], columns: number, wide: string[] = []): T[][] {
  const out: T[][] = [];
  let open: T[] | undefined;
  for (const a of apps) {
    if (wide.includes(a.id)) {
      out.push([a]);
      open = undefined;
    } else if (open && open.length < columns) open.push(a);
    else {
      open = [a];
      out.push(open);
    }
  }
  return out;
}

/** Stored workspaces outlive app deletions and older releases: drop what no longer fits. */
export function repair<T extends Stored & { apps: { id: string }[] }>(lib: T): T {
  if (!lib.workspaces) return lib;
  const real = new Set(lib.apps.map((a) => a.id)),
    seen = new Set<string>();
  const ids = (list: unknown) => (Array.isArray(list) ? [...new Set(list.filter((x): x is string => real.has(x)))] : undefined);
  const clean = (v?: ViewPrefs): ViewPrefs | undefined =>
    v && typeof v === 'object'
      ? {
          ...(v.snapshot === true && { snapshot: true as const }),
          ...(v.layout && Object.hasOwn(LAYOUTS, v.layout) && { layout: v.layout }),
          ...(Array.isArray(v.order) && { order: ids(v.order) }),
          ...(Array.isArray(v.favorites) && { favorites: ids(v.favorites) }),
          ...(Array.isArray(v.recent) && { recent: ids(v.recent)?.slice(0, 30) }),
          ...(v.shape === 'circle' && { shape: v.shape }),
          ...(typeof v.byName === 'boolean' && { byName: v.byName }),
          ...(typeof v.hideNames === 'boolean' && { hideNames: v.hideNames }),
          ...((v.iconSize === 'small' || v.iconSize === 'large') && { iconSize: v.iconSize }),
          ...((v.density === 'tight' || v.density === 'roomy') && { density: v.density }),
        }
      : undefined;
  const saved = (Array.isArray(lib.workspaces) ? lib.workspaces : []).flatMap((w) => {
    if (!w || typeof w.id !== 'string' || typeof w.name !== 'string' || !w.name.trim() || seen.has(w.id)) return [];
    seen.add(w.id);
    return [
      {
        ...w,
        ...(w.views && { views: { apps: clean(w.views.apps), scripts: clean(w.views.scripts) } }),
        apps: w.id === HOME ? undefined : (ids(w.apps) ?? []),
        order: ids(w.order),
        wide: ids(w.wide),
        layout: w.layout && Object.hasOwn(LAYOUTS, w.layout) ? w.layout : undefined,
        accent: w.accent && Object.hasOwn(ACCENTS, w.accent) ? w.accent : undefined,
        iconSize: w.iconSize === 'small' || w.iconSize === 'large' ? w.iconSize : undefined,
        // Screens call string methods on these two.
        icon: typeof w.icon === 'string' ? w.icon : undefined,
        background: typeof w.background === 'string' ? w.background : undefined,
      },
    ];
  });
  // Home counts toward the limit even while it is only synthesized.
  const kept = [...saved.filter((w) => w.id === HOME), ...saved.filter((w) => w.id !== HOME).slice(0, LIMIT - 1)];
  return { ...lib, workspaces: kept, active: kept.some((w) => w.id === lib.active) ? lib.active : HOME };
}

export const FILE_MAX = 50_000;
type Ref = { id: string; name: string; wide?: boolean };

/** Settings and app references in launcher order. App code is not included. */
export function exportWorkspace(w: Workspace, apps: MiniApp[]): string {
  const refs: Ref[] = arrange(members(apps, w), w).map((a) => ({ id: a.id, name: a.name, ...(w.wide?.includes(a.id) && { wide: true }) }));
  const allowed = new Set(refs.map((r) => r.id));
  const portable = (v?: ViewPrefs) => (v ? { ...v, recent: undefined, order: v.order?.filter((id) => allowed.has(id)), favorites: v.favorites?.filter((id) => allowed.has(id)) } : undefined);
  return JSON.stringify(
    {
      views: w.views ? { apps: portable(w.views.apps), scripts: portable(w.views.scripts) } : undefined,
      adhdmaxxWorkspace: 1,
      name: w.name,
      layout: w.layout,
      accent: w.accent,
      background: w.background && Object.hasOwn(ACCENTS, w.background) ? w.background : undefined,
      byName: w.byName,
      icon: w.icon?.startsWith('data:') ? undefined : w.icon,
      shape: w.shape,
      hideNames: w.hideNames,
      iconSize: w.iconSize,
      apps: refs,
    },
    null,
    2,
  );
}

/** Adds a new workspace and opens it. Apps match by id, then by name. */
export function importWorkspace<T extends Stored & { apps: MiniApp[] }>(lib: T, text: string, id: string): { lib: T; missing: string[] } {
  if (text.length > FILE_MAX) throw new Error('Workspace file is too large');
  let m: any;
  try {
    m = JSON.parse(text);
  } catch {
    throw new Error('Not a workspace file: invalid JSON');
  }
  if (m?.adhdmaxxWorkspace !== 1 || typeof m.name !== 'string' || !m.name.trim() || !Array.isArray(m.apps)) throw new Error('Not a workspace file');
  const found: string[] = [],
    wide: string[] = [],
    missing: string[] = [];
  const remap = new Map<string, string>();
  for (const ref of m.apps as Partial<Ref>[]) {
    const app = lib.apps.find((a) => a.id === ref?.id) ?? lib.apps.find((a) => a.name === ref?.name);
    if (!app) missing.push(String(ref?.name ?? 'Unnamed').slice(0, 80));
    else {
      // Every resolved reference maps, even a duplicate: preferences may name either.
      if (typeof ref.id === 'string') remap.set(ref.id, app.id);
      if (found.includes(app.id)) continue;
      found.push(app.id);
      if (ref.wide) wide.push(app.id);
    }
  }
  const taken = new Set(workspaces(lib).map((w) => w.name));
  const base = m.name.trim().slice(0, 30);
  let name = base;
  for (let n = 2; taken.has(name); n++) name = `${base.slice(0, 27)} ${n}`;
  const mapped = (xs: unknown) => (Array.isArray(xs) ? xs.flatMap((x) => remap.get(x) ?? []) : undefined);
  const restore = (v?: ViewPrefs) => (v ? { ...v, recent: undefined, order: mapped(v.order), favorites: mapped(v.favorites) } : undefined);
  const next: Workspace = {
    ...(m.views && { views: { apps: restore(m.views.apps), scripts: restore(m.views.scripts) } }),
    id,
    name,
    apps: found,
    order: found,
    wide,
    byName: !!m.byName,
    layout: Object.hasOwn(LAYOUTS, m.layout) ? m.layout : 'list',
    accent: Object.hasOwn(ACCENTS, m.accent) ? m.accent : undefined,
    icon: typeof m.icon === 'string' && m.icon && m.icon.length <= 40 ? m.icon : undefined,
    background: Object.hasOwn(ACCENTS, m.background) ? m.background : undefined,
    shape: m.shape === 'circle' ? 'circle' : undefined,
    hideNames: !!m.hideNames,
    iconSize: m.iconSize === 'small' || m.iconSize === 'large' ? m.iconSize : undefined,
  };
  return { lib: { ...saveWorkspace(lib, repair({ apps: lib.apps, workspaces: [next] }).workspaces[0]!), active: id }, missing };
}

export type Entry<T> = { id: string; app?: T; folder?: string; apps: T[] };

/** Launcher tiles. A folder sits where its first app would. */
export function tiles<T extends { id: string; folder?: string }>(apps: T[], folders: boolean): Entry<T>[] {
  const out: Entry<T>[] = [];
  const index = new Map<string, Entry<T>>();
  for (const app of apps) {
    const folder = folders ? app.folder : undefined;
    const found = folder ? index.get(folder) : undefined;
    if (found) found.apps.push(app);
    else if (folder) {
      const entry = { id: `folder:${folder}`, folder, apps: [app] };
      index.set(folder, entry);
      out.push(entry);
    } else out.push({ id: app.id, app, apps: [app] });
  }
  return out;
}

/** Group list entries without duplicating folders containing both pinned and other apps. */
export function listGroups<T extends { pinned?: boolean }>(entries: Entry<T>[]) {
  const pinned = entries.filter((e) => e.apps.some((a) => a.pinned));
  const other = entries.filter((e) => !e.apps.some((a) => a.pinned));
  return [
    { title: 'Pinned', entries: pinned },
    { title: 'All apps', entries: other },
  ].filter((g) => g.entries.length > 0);
}

/** Apps, then scripts. A folder is a script folder only when everything in it is one. */
export function byKind<T extends { kind?: string }>(entries: Entry<T>[]) {
  const script = (e: Entry<T>) => e.apps.every((a) => a.kind === 'script');
  const split = [
    { title: 'Apps', entries: entries.filter((e) => !script(e)) },
    { title: 'Scripts', entries: entries.filter(script) },
  ].filter((g) => g.entries.length > 0);
  // One kind needs no heading.
  return split.length > 1 ? split : [{ title: undefined, entries }];
}

/** Renames a folder, or dissolves it when `to` is blank. Apps are never removed. */
export const renameFolder = <T extends { folder?: string }>(apps: T[], from: string, to = ''): T[] => apps.map((a) => (a.folder === from ? { ...a, folder: to.trim().slice(0, 30) || undefined } : a));

/** Give each item one home, even when multiple tags match. */
export function collections(entries: Entry<MiniApp>[], fallback: string) {
  const buckets = new Map<string, Entry<MiniApp>[]>([['Pinned', []]]);
  for (const e of entries) {
    const a = e.apps[0]!;
    const title = a.pinned ? 'Pinned' : a.folder ? `Folder · ${a.folder}` : a.tags?.[0] ? `#${a.tags[0]}` : fallback;
    const bucket = buckets.get(title) ?? [];
    bucket.push(e);
    buckets.set(title, bucket);
  }
  return Array.from(buckets, ([title, entries]) => ({ title, entries })).filter((g) => g.entries.length);
}
