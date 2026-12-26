import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launcherMetrics } from '../src/workspace-style.ts';
import { arrange, exportWorkspace, importWorkspace, listGroups, moved, repair, tiles, type Workspace } from '../src/workspaces.ts';

test('launcher adapts to width, density and larger text', () => {
  assert.equal(launcherMetrics(393, 'grid', 1).columns, 4);
  assert.equal(launcherMetrics(393, 'compact', 1).columns, 5);
  assert.equal(launcherMetrics(320, 'compact', 1).columns, 4);
  assert.equal(launcherMetrics(393, 'grid', 1.5).grid, false);
  assert.equal(launcherMetrics(393, 'grouped', 1).grid, false);
});

test('pinned folders appear once in grouped list', () => {
  const entries = tiles([{ id: 'a', folder: 'Tools', pinned: true }, { id: 'b', folder: 'Tools' }, { id: 'c' }], true);
  const groups = listGroups(entries);
  assert.deepEqual(
    groups.map((g) => [g.title, g.entries.map((e) => e.id)]),
    [
      ['Pinned', ['folder:Tools']],
      ['All apps', ['c']],
    ],
  );
  assert.equal(groups[0]!.entries[0]!.apps.length, 2);
});

test('grouped layout persists and manual order cannot cross pin boundary', () => {
  const apps = ['a', 'b', 'c'].map((id, i) => ({ id, name: id, code: '', storage: false, pinned: i === 0 }));
  const w: Workspace = { id: 'w', name: 'Work', layout: 'grouped', apps: apps.map((a) => a.id) };
  const lib = { apps, workspaces: [w] };
  assert.equal(repair(lib).workspaces[0]!.layout, 'grouped');
  assert.equal(importWorkspace(lib, exportWorkspace(w, apps), 'new').lib.workspaces.at(-1)!.layout, 'grouped');
  assert.deepEqual(moved(arrange(apps, w), 'b', -1), ['a', 'b', 'c']);
  assert.deepEqual(moved(arrange(apps, w), 'b', 1), ['a', 'c', 'b']);
});
