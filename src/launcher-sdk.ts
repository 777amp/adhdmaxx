import { HostError } from './errors.ts';
import type { MiniApp } from './core.ts';
import { ACCENTS, activeWorkspace, configure, LAYOUTS, members, saveWorkspace, sectionView, type ViewPrefs, type Workspace } from './workspaces.ts';

type Lib = { apps: MiniApp[]; workspaces?: Workspace[]; active?: string };
type Patch = Record<string, unknown>;
const has = (o: object, v: unknown): v is string => typeof v === 'string' && Object.hasOwn(o, v);
const icon = (v: unknown) => {
  if (v === null) return undefined;
  if (typeof v !== 'string' || !v || (!v.startsWith('data:image/') && v.length > 40)) throw new HostError('invalid', 'icon: an SF Symbol name, emoji or image data URI');
  return v;
};
const color = (v: unknown) => {
  if (!has(ACCENTS, v)) throw new HostError('invalid', `color: one of ${Object.keys(ACCENTS).join(', ')}`);
  return v as keyof typeof ACCENTS;
};

/** host.launcher: the open workspace and its app icons. */
export function launcherCall<T extends Lib>(lib: T, method: string, key: string, value: unknown): { lib: T; result: unknown } {
  const w = activeWorkspace(lib),
    p = (value ?? {}) as Patch;
  if (method === 'launcher.get') {
    const { name, layout = 'grid', accent = 'blue', shape = 'squircle', hideNames, background } = sectionView(w, w.lastSection === 'scripts' ? 'scripts' : 'apps');
    return {
      lib,
      result: {
        workspace: { name, layout, color: accent, icon: w.icon, shape, names: !hideNames, background },
        apps: members(lib.apps, w).map((a) => ({ id: a.id, name: a.name, folder: a.folder, icon: a.icon, color: a.tint })),
      },
    };
  }
  if (method === 'launcher.set') {
    let next: Workspace = { ...w };
    const viewPatch: ViewPrefs = {};
    if ('layout' in p) {
      if (!has(LAYOUTS, p.layout)) throw new HostError('invalid', `layout: one of ${Object.keys(LAYOUTS).join(', ')}`);
      next.layout = viewPatch.layout = p.layout as Workspace['layout'];
    }
    if ('color' in p) next.accent = color(p.color);
    if ('icon' in p) next.icon = icon(p.icon);
    if ('shape' in p) next.shape = viewPatch.shape = p.shape === 'circle' ? 'circle' : undefined;
    if ('names' in p) next.hideNames = viewPatch.hideNames = !p.names;
    if ('background' in p) next.background = p.background === null ? undefined : String(p.background).startsWith('data:image/') ? String(p.background) : color(p.background);
    // Explicit SDK workspace-wide settings must also update existing section overrides.
    if (Object.keys(viewPatch).length) {
      for (const section of ['apps', 'scripts'] as const) {
        if (next.views?.[section]) next = configure(next, section, viewPatch);
      }
    }
    return { lib: saveWorkspace(lib, next), result: null };
  }
  const found = lib.apps.find((a) => a.id === key) ?? lib.apps.find((a) => a.name === key);
  if (!found) throw new HostError('invalid', `No mini-app: ${key}`);
  const next: MiniApp = { ...found };
  if ('icon' in p) next.icon = icon(p.icon);
  if ('color' in p) next.tint = color(p.color);
  if ('folder' in p) next.folder = p.folder ? String(p.folder).slice(0, 30) : undefined;
  return { lib: { ...lib, apps: lib.apps.map((a) => (a.id === found.id ? next : a)) }, result: null };
}
