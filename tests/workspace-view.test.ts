import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launcherMetrics, palettes } from '../src/workspace-style.ts';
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

test('workspace text and action colours meet 4.5:1 contrast', () => {
  const luminance = (hex: string) => {
    const channels = hex
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
  };
  const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
  for (const p of Object.values(palettes)) {
    for (const surface of [p.bg, p.surface, p.elevated]) {
      assert.ok(contrast(p.text, surface) >= 4.5);
      assert.ok(contrast(p.secondary, surface) >= 4.5);
    }
    assert.ok(contrast(p.onAccent, p.accent) >= 4.5);
  }
});
