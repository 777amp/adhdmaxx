import { guestHtml, newId, visibleApps, fromTemplate } from '../src/core.ts';
import { activeWorkspace, arrange, members, removeWorkspace, rows, saveWorkspace, workspaces, exportWorkspace, importWorkspace, repair, tiles, byKind, configure, sectionView } from '../src/workspaces.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launcherCall } from '../src/launcher-sdk.ts';
import { moveTo, slotAt } from '../src/drag.ts';

const step = (list: { id: string; pinned?: boolean }[], id: string, by: number) => moveTo(list, id, list.findIndex((i) => i.id === id) + by).map((i) => i.id);
test('search filters and sort leaves the stored order alone', () => {
  const apps = ['beta', 'Alpha'].map((name) => ({ id: name, name, code: '', storage: false }));
  assert.deepEqual(
    visibleApps(apps, '', true).map((a) => a.name),
    ['Alpha', 'beta'],
  );
  assert.deepEqual(
    visibleApps(apps, ' ALP', false).map((a) => a.name),
    ['Alpha'],
  );
  assert.equal(apps[0]!.name, 'beta');
});
test('pinned apps come first and ids do not repeat', () => {
  const apps = [
    { id: 'a', name: 'A', code: '', storage: false },
    { id: 'b', name: 'B', code: '', storage: false, pinned: true },
  ];
  assert.deepEqual(
    visibleApps(apps, '', true).map((a) => a.id),
    ['b', 'a'],
  );
  assert.equal(new Set(Array.from({ length: 100 }, newId)).size, 100);
});
test('groups filter and guest assets are escaped', () => {
  const apps = [
    { id: '1', name: 'A', code: '', storage: false, folder: 'F', tags: ['t'] },
    { id: '2', name: 'B', code: '', storage: false },
  ];
  for (const g of ['F', '#t'])
    assert.deepEqual(
      visibleApps(apps, '', false, g).map((a) => a.id),
      ['1'],
    );
  assert.ok(!guestHtml('', { 'a.html': '</script><b>' }).includes('</script><b>'));
});
test('workspaces keep old settings, collections, order and Home', () => {
  const app = (id: string, pinned = false) => ({ id, name: id, code: '', storage: false, pinned });
  const apps = [app('a'), app('b'), app('c', true)];
  const old: { grid: boolean; byName: boolean; workspaces?: any[]; active?: string } = { grid: true, byName: false };
  assert.equal(activeWorkspace(old).layout, 'grid');
  const added = { ...saveWorkspace(old, { id: 'w', name: 'Work', apps: ['a', 'b'] }), active: 'w' };
  assert.deepEqual(
    workspaces(added).map((w) => w.id),
    ['home', 'w'],
  );
  assert.deepEqual(
    members(apps, activeWorkspace(added)).map((a) => a.id),
    ['a', 'b'],
  );
  const shown = arrange(apps, { id: 'w', name: 'w', order: ['b', 'a'] });
  assert.deepEqual(
    shown.map((a) => a.id),
    ['c', 'b', 'a'],
  );
  assert.deepEqual(step(shown, 'a', -1), ['c', 'a', 'b']);
  assert.deepEqual(step(shown, 'b', -1), ['c', 'b', 'a']); // cannot pass a pinned app
  assert.equal(removeWorkspace(added, 'w').active, 'home');
  assert.equal(removeWorkspace(added, 'home'), added);
  assert.throws(() => saveWorkspace(old, { id: 'x', name: ' ' }), /name/);
  let full = old;
  for (let i = 0; i < 11; i++) full = saveWorkspace(full, { id: `${i}`, name: 'n' });
  assert.throws(() => saveWorkspace(full, { id: 'more', name: 'n' }), /limit 12/);
  assert.deepEqual(
    rows(apps, 2, ['b']).map((r) => r.map((a) => a.id)),
    [['a'], ['b'], ['c']],
  );
  assert.deepEqual(
    rows(apps, 3).map((r) => r.length),
    [3],
  );
});
test('stored workspaces drop deleted apps and bad values', () => {
  const lib: any = { apps: [{ id: 'a' }], active: 'gone', workspaces: [null, { id: 'w', name: 'W', apps: ['a', 'a', 'x'], wide: ['x'], layout: 'nope' }, { id: 'w', name: 'dup' }] };
  const out: any = repair(lib);
  assert.equal(out.active, 'home');
  assert.equal(out.workspaces.length, 1);
  assert.deepEqual([out.workspaces[0].apps, out.workspaces[0].wide, out.workspaces[0].layout], [['a'], [], undefined]);
});
test('a workspace exports and imports by id or name, never overwriting', () => {
  const app = (id: string, name = id) => ({ id, name, code: '', storage: false });
  const w = { id: 'w', name: 'Work', apps: ['a', 'b'], order: ['b', 'a'], wide: ['a'], layout: 'dashboard' as const };
  const text = exportWorkspace(w, [app('a'), app('b'), app('c')]);
  const lib = { apps: [app('a'), app('z', 'other')], grid: false, workspaces: [w] };
  const { lib: next, missing } = importWorkspace(lib, text, 'new');
  const made = workspaces(next).find((x) => x.id === 'new')!;
  assert.deepEqual([made.name, made.apps, made.wide, made.layout], ['Work 2', ['a'], ['a'], 'dashboard']);
  assert.deepEqual(missing, ['b']);
  assert.throws(() => importWorkspace(lib, '{', 'n'), /invalid JSON/);
  assert.throws(() => importWorkspace(lib, '{"apps":[]}', 'n'), /Not a workspace/);
});
test('a template makes a clean copy under the same name', () => {
  const apps = [{ id: 't', name: 'Base', code: '1', storage: true, template: true, pinned: true, packageId: 'p' }];
  const made = fromTemplate(apps, 't', 'n')[1]!;
  assert.deepEqual([made.id, made.name, made.code, made.storage, made.pinned, made.template, made.packageId], ['n', 'Base', '1', false, false, undefined, undefined]);
});
test('launcher tiles gather folders where their first app sits', () => {
  const list = [{ id: 'a' }, { id: 'b', folder: 'F' }, { id: 'c' }, { id: 'd', folder: 'F' }];
  assert.deepEqual(
    tiles(list, true).map((e) => [e.id, e.apps.length]),
    [
      ['a', 1],
      ['folder:F', 2],
      ['c', 1],
    ],
  );
  assert.equal(tiles(list, false).length, 4);
});
test('host.launcher changes the workspace and icons, refusing bad values', () => {
  const lib = { apps: [{ id: 'a', name: 'A', code: '', storage: false }] };
  const set = launcherCall(lib, 'launcher.set', '', { color: 'pink', background: 'teal' }).lib;
  assert.equal((launcherCall(set, 'launcher.get', '', null).result as any).workspace.background, 'teal');
  assert.equal(launcherCall(lib, 'launcher.app', 'A', { icon: '🎨' }).lib.apps[0]!.icon, '🎨');
  assert.throws(() => launcherCall(lib, 'launcher.set', '', { color: 'nope' }), /color/);
});
test('host.launcher reads the visible section and applies workspace settings despite section overrides', () => {
  const base = { id: 'w', name: 'Work', lastSection: 'scripts' as const };
  const w = configure(configure(base, 'apps', { layout: 'grid', favorites: ['a'] }), 'scripts', { layout: 'dense', shape: 'circle' });
  const lib = { apps: [{ id: 'a', name: 'A', code: '', storage: false }], workspaces: [w], active: 'w' };
  assert.equal((launcherCall(lib, 'launcher.get', '', null).result as any).workspace.layout, 'dense');
  const next = activeWorkspace(launcherCall(lib, 'launcher.set', '', { layout: 'list', shape: 'squircle', names: false }).lib);
  for (const key of ['apps', 'scripts'] as const) {
    const view = sectionView(next, key);
    assert.equal(view.layout, 'list');
    assert.equal(view.shape, undefined);
    assert.equal(view.hideNames, true);
  }
  assert.deepEqual(sectionView(next, 'apps').favorites, ['a']);
});
test('stored workspaces drop icons and backgrounds that are not text', () => {
  const [w] = repair({ apps: [], workspaces: [{ id: 'w', name: 'W', icon: 5, background: {} } as any] }).workspaces!;
  assert.deepEqual([w!.icon, w!.background], [undefined, undefined]);
});
test('workspace limit counts Home, and a color background survives export', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ id: `w${i}`, name: `W${i}` }));
  assert.equal(workspaces(repair({ apps: [], workspaces: many })).length, 12);
  const text = exportWorkspace({ id: 'x', name: 'X', background: 'pink' }, []);
  assert.equal(importWorkspace({ apps: [] as any[] }, text, 'y').lib.workspaces!.at(-1)!.background, 'pink');
});
test('a dragged point maps to a slot inside the list', () => {
  assert.equal(slotAt(150, 120, 100, 104, 4, 6), 5);
  assert.equal(slotAt(-20, -20, 100, 104, 4, 6), 0);
  assert.equal(slotAt(999, 999, 100, 104, 4, 6), 5);
});
test('the launcher separates scripts only when a workspace has both kinds', () => {
  const app = (id: string, kind?: 'script', folder?: string) => ({ id, kind, folder });
  const split = byKind(tiles([app('a'), app('s', 'script'), app('m', 'script', 'F'), app('n', undefined, 'F'), app('o', 'script', 'G')], true));
  assert.deepEqual(
    split.map((g) => [g.title, g.entries.map((e) => e.id)]),
    [
      ['Apps', ['a', 'folder:F']],
      ['Scripts', ['s', 'folder:G']],
    ],
  );
  assert.equal(byKind(tiles([app('s', 'script')], true))[0]!.title, undefined);
});
test('a workspace export keeps a typed icon', () => {
  const text = exportWorkspace({ id: 'x', name: 'X', icon: '🚀' }, []);
  assert.equal(importWorkspace({ apps: [] as any[] }, text, 'y').lib.workspaces!.at(-1)!.icon, '🚀');
});
