import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeWorkspace, arrange, configure, sectionView, inSection, collections, tiles, repair, exportWorkspace, importWorkspace, LAYOUTS, transientReset, scopedSelection } from '../src/workspaces.ts';
import { toggleCollapsed } from '../src/pack.ts';
import { readFileSync } from 'node:fs';
import { launcherMetrics } from '../src/workspace-style.ts';
import { isFolderDrop } from '../src/drag.ts';
import { newId } from '../src/core.ts';
const apps = ['a', 'b', 'c'].map((id) => ({ id, name: id, code: '', storage: false, kind: id === 'b' ? 'script' : 'app', folder: 'Shared' }));
const legacy = { id: 'w', name: 'Work', apps: ['a', 'b', 'c'], order: ['c', 'b', 'a'], layout: 'list', iconSize: 'large' };
test('both launchers start on Home and mixed folders split before grouping', () => {
  for (const key of ['apps', 'scripts']) {
    assert.equal(sectionView(activeWorkspace({}), key).layout, 'grid');
    const visible = apps.filter((a) => inSection(a, key));
    assert.deepEqual(
      tiles(arrange(visible, legacy), true)[0].apps.map((a) => a.id),
      key === 'apps' ? ['c', 'a'] : ['b'],
    );
  }
});
test('all layouts preserve membership, sibling order and prior preferences through JSON and repair', () => {
  for (const layout of Object.keys(LAYOUTS)) {
    const one = configure(legacy, 'scripts', { layout, order: ['b'], density: 'tight', favorites: ['b', 'gone'], recent: ['gone', 'b'] });
    const two = configure(one, 'apps', { layout: 'classic', iconSize: undefined, order: ['a', 'c'] });
    const w = repair(JSON.parse(JSON.stringify({ apps, workspaces: [two] }))).workspaces[0];
    const scripts = sectionView(w, 'scripts');
    assert.equal(scripts.layout, layout);
    assert.equal(scripts.density, 'tight');
    assert.equal(scripts.iconSize, 'large');
    assert.deepEqual(scripts.order, ['b']);
    assert.deepEqual(scripts.favorites, ['b']);
    assert.deepEqual(scripts.recent, ['b']);
    assert.equal(sectionView(w, 'apps').iconSize, undefined);
    assert.deepEqual(w.apps, legacy.apps);
    assert.deepEqual(w.order, ['c', 'b', 'a']);
    assert.equal(legacy.views, undefined);
  }
});
test('portable preferences remap installations without exporting history', () => {
  const w = configure(legacy, 'scripts', { layout: 'dense', order: ['b'], favorites: ['b'], recent: ['b'] });
  const text = exportWorkspace(w, apps);
  assert.ok(!text.includes('recent'));
  const result = importWorkspace({ apps: apps.map((a) => ({ ...a, id: `${a.id}2` })) }, text, 'new');
  const v = sectionView(activeWorkspace(result.lib), 'scripts');
  assert.deepEqual(v.favorites, ['b2']);
  assert.deepEqual(v.order, ['b2']);
  assert.equal(v.layout, 'dense');
});
test('partial imported views inherit defaults while configured views can clear them', () => {
  const original = { ...legacy, byName: true, hideNames: true, shape: 'circle' as const, views: { apps: { favorites: ['a'] }, scripts: { byName: false, hideNames: false } } };
  const installed = apps.map((a) => ({ ...a, id: `${a.id}2` }));
  const imported = activeWorkspace(importWorkspace({ apps: installed }, exportWorkspace(original, apps), 'new').lib);
  const view = sectionView(imported, 'apps');
  assert.equal(view.layout, 'list');
  assert.equal(view.iconSize, 'large');
  assert.equal(view.shape, 'circle');
  assert.equal(view.byName, true);
  assert.equal(view.hideNames, true);
  assert.deepEqual(view.order, imported.order);
  assert.deepEqual(view.favorites, ['a2']);
  assert.equal(sectionView(imported, 'scripts').byName, false);
  assert.equal(sectionView(imported, 'scripts').hideNames, false);
  const configured = configure(imported, 'apps', { iconSize: undefined, shape: undefined });
  const roundTrip = activeWorkspace(importWorkspace({ apps: installed }, exportWorkspace(configured, installed), 'copy').lib);
  assert.equal(sectionView(roundTrip, 'apps').iconSize, undefined);
  assert.equal(sectionView(roundTrip, 'apps').shape, undefined);
});
test('collections show each entry once with pins before folder and tag groups', () => {
  const grouped = collections(tiles([apps[0], { ...apps[1], pinned: true }, { ...apps[2], folder: undefined, tags: ['work', 'other'] }], false), 'Apps');
  assert.deepEqual(
    grouped.map((g) => g.title),
    ['Pinned', 'Folder · Shared', '#work'],
  );
  assert.deepEqual(
    grouped.flatMap((g) => g.entries.map((e) => e.id)),
    ['b', 'a', 'c'],
  );
});
test('density respects width and accessibility text', () => {
  for (const [density, n] of [
    ['roomy', 3],
    [undefined, 4],
    ['tight', 5],
  ]) {
    assert.equal(launcherMetrics(393, 'grid', 1, undefined, density).columns, n);
    assert.equal(launcherMetrics(393, 'grid', 1.6, undefined, density).columns, 1);
  }
  assert.equal(launcherMetrics(393, 'dense', 1).grid, false);
});
test('same-tick local installs remain distinct when random prefixes repeat', (t) => {
  t.mock.method(Date, 'now', () => 12345);
  t.mock.method(globalThis.crypto, 'getRandomValues', () => new Uint32Array(3));
  const first = newId();
  assert.match(first, /^9ix-0{24}-[a-z0-9]+$/);
  assert.notEqual(first, newId());
});
test('local installs still work on hosts without Web Crypto', (t) => {
  t.mock.getter(globalThis, 'crypto', () => undefined);
  t.mock.method(Date, 'now', () => 12345);
  t.mock.method(Math, 'random', () => 0.5);
  assert.notEqual(newId(), newId());
});
test('a delayed batch action only targets current workspace and section members', () => {
  const lib = { apps, active: 'w', workspaces: [{ ...legacy, apps: ['a', 'b'], lastSection: 'apps' as const }] };
  const ids = new Set(['a', 'b', 'c']);
  assert.deepEqual([...scopedSelection(lib, { id: 'w', section: 'apps' }, ids)], ['a']);
  assert.equal(scopedSelection(lib, { id: 'w', section: 'scripts' }, ids).size, 0);
  assert.equal(scopedSelection(lib, { id: 'home', section: 'apps' }, ids).size, 0);
  const switched = { ...lib, workspaces: [{ ...lib.workspaces[0]!, lastSection: 'scripts' as const }] };
  assert.equal(scopedSelection(switched, { id: 'w', section: 'apps' }, ids).size, 0);
});
test('a section change drops selection, and only a workspace change drops filters', () => {
  const at = { id: 'w', section: 'apps' } as const;
  assert.equal(transientReset(at, at), 'none');
  assert.equal(transientReset(at, { id: 'w', section: 'scripts' }), 'selection');
  assert.equal(transientReset(at, { id: 'x', section: 'apps' }), 'all');
});
test('folder drops use the final position against the premeasured target', () => {
  const bounds = { top: 100, bottom: 148 };
  assert.equal(isFolderDrop('a', 99, bounds), false);
  assert.equal(isFolderDrop('a', 100, bounds), true);
  assert.equal(isFolderDrop('a', 147, bounds), true);
  assert.equal(isFolderDrop('a', 148, bounds), false);
  assert.equal(isFolderDrop('folder:Shared', 120, bounds), false);
  assert.equal(isFolderDrop('a', 120), false);
});
test('tapping a folder shown open by a search collapses it', () => {
  assert.deepEqual(toggleCollapsed(['src/'], 'src/', true), ['src/']);
  assert.deepEqual(toggleCollapsed([], 'src/', true), ['src/']);
  assert.deepEqual(toggleCollapsed(['src/'], 'src/', false), []);
  assert.deepEqual(toggleCollapsed([], 'src/', false), ['src/']);
});
test('the SDK types accept every launcher layout', () => {
  const union = readFileSync('sdk/host.d.ts', 'utf8').match(/set\(patch: \{ layout\?: ([^;]+);/)![1]!;
  assert.deepEqual(
    union
      .split('|')
      .map((s) => s.trim().slice(1, -1))
      .sort(),
    Object.keys(LAYOUTS).sort(),
  );
});
test('references with the same name all restore their preferences', () => {
  const text = JSON.stringify({
    adhdmaxxWorkspace: 1,
    name: 'Dup',
    apps: [
      { id: 'a', name: 'same' },
      { id: 'b', name: 'same' },
    ],
    views: { apps: { favorites: ['b'], order: ['b', 'a'] } },
  });
  const result = importWorkspace({ apps: [{ id: 'c', name: 'same', code: '', storage: false }] }, text, 'new');
  const w = activeWorkspace(result.lib);
  assert.deepEqual(w.apps, ['c']);
  assert.deepEqual(sectionView(w, 'apps').favorites, ['c']);
  assert.deepEqual(sectionView(w, 'apps').order, ['c']);
});
