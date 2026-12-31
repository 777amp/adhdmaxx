import test from 'node:test';
import assert from 'node:assert/strict';
import { setInteractionUI, packageMeta } from '../src/core.ts';
import { parseUi } from '../src/ui-schema.ts';
import { transferOrder } from '../src/reorder.ts';
import { documentResolver } from '../src/paper.ts';
import { withStore, template } from './support/helpers.ts';
const ui = (root: unknown) => parseUi({ version: 1, root });
const editor = { type: 'richText', onEvent: 'h1', runs: [{ text: 'Hello', italic: true, link: 'https://example.org' }] };
const drag = { type: 'transfer', onEvent: 'h2', columns: 2, items: [{ id: 'x', label: 'Drop', payload: { kind: 'text', value: 'hello' } }] };
test('rich runs, edits and selections use a closed, bounded schema', () => {
  assert.deepEqual(ui(editor), editor);
  for (const run of [{ size: 300 }, { color: 'red' }, { link: 'javascript:alert(1)' }, { link: 'file:///private' }, { html: '<div>' }, { heading: 4 }, { text: 'a'.repeat(50001) }])
    assert.throws(() => ui({ ...editor, runs: [{ text: 'x', ...run }] }), /richText.runs/);
  for (const command of [
    { id: 1, action: 'select', selection: { start: -1, length: 2 } },
    { id: 2, action: 'copy', path: 'private' },
    { id: 3, action: 'link', value: 'file:///x' },
  ])
    assert.throws(() => ui({ ...editor, command }), /command/);
  ui({ ...editor, command: { id: 1, action: 'select', selection: { start: 2, length: 0 } } });
  assert.throws(() => ui({ type: 'column', children: Array(21).fill(editor) }), /Too many/);
});
test('transfer payloads cannot smuggle native paths, grants or raw URLs', () => {
  ui(drag);
  for (const payload of [
    { kind: 'image', file: { path: '../x' } },
    { kind: 'file', file: { id: 'x', bookmark: 'forged' } },
    { kind: 'file', file: '/etc/hosts' },
    { kind: 'url', value: 'file:///x' },
    { kind: 'text', value: 'x', owner: 'other' },
  ])
    assert.throws(() => ui({ ...drag, items: [{ ...drag.items[0], payload }] }), /transfer.items/);
  for (const patch of [{ owner: 'other' }, { columns: 2.1 }, { accept: ['html'] }, { external: 'all' }, { items: drag.items.concat(drag.items) }]) assert.throws(() => ui({ ...drag, ...patch }));
  const resolve = documentResolver({ storage: false, folders: false, id: 'abc', code: '', name: 'A' }, []);
  assert.throws(() => resolve({ id: 'other' }), { code: 'permission' });
  assert.throws(() => resolve('my.png'), { code: 'permission' });
});
test('grid and list use the same local insertion semantics with accessible moves and external isolation', () => {
  const ids = ['a', 'b', 'c'];
  const event = { phase: 'drop', board: '1', source: 'a' };
  assert.deepEqual(transferOrder(ids, '1', 2, event), ['b', 'c', 'a']);
  assert.deepEqual(transferOrder(ids, '1', 0, { ...event, source: 'c' }), ['c', 'a', 'b']);
  assert.deepEqual(transferOrder(ids, '1', 1, { phase: 'move', offset: -1 }), ['b', 'a', 'c']);
  for (const rejected of [
    { ...event, external: true },
    { ...event, board: '2' },
    { ...event, phase: 'cancel' },
    { ...event, source: 'gone' },
  ])
    assert.equal(transferOrder(ids, '1', 1, rejected), undefined);
});
test('the UI capability and manifest gate agree on older IPAs', async () => {
  setInteractionUI(false);
  try {
    assert.throws(() => packageMeta({ requires: { ui: 7 } }), /has 6/);
    const guest = await withStore('console.log(String(host.capabilities.ui))');
    assert.deepEqual(guest.logs, ['6']);
  } finally {
    setInteractionUI(true);
  }
});
test('guest markup helpers emit safe attributed text and ignore resource loads', async () => {
  const g = await withStore(`const md=host.ui.importRich('# Title\\n**bold**','markdown');
  const html=host.ui.importRich('<strong>Hello</strong><a href="file:///x">bad</a><img src="https://example.org/x">','html');
  console.log(JSON.stringify({md,html,escaped:host.ui.exportRich([{text:'<x>',bold:true}],'html'),markdown:host.ui.exportRich(html,'markdown')}))`);
  const r = JSON.parse(g.logs[0]!);
  assert.equal(r.md[0].heading, 1);
  assert.equal(r.md.at(-1).bold, true);
  assert.equal(r.html[1].link, undefined);
  assert.equal(r.escaped, '<strong>&lt;x&gt;</strong>');
  assert.equal(r.markdown, '**Hello**bad');
});
test('interactive rich editor restores serialized attributed content through host storage', async () => {
  const code = template('rich-diagnostics');
  const g = await withStore(code);
  assert.deepEqual(g.errors, []);
  const field = () => g.node((n) => n.type === 'richText');
  const runs = [{ text: 'Saved', size: 22, color: '#991111', strike: true }];
  await g.fire(field().onEvent, { phase: 'change', selection: { start: 5, length: 0 }, runs });
  await g.fire(g.node((n) => n.title === 'Save draft').onPress);
  await g.fire(g.node((n) => n.title === 'Load HTML sample').onPress);
  await g.fire(g.node((n) => n.title === 'Restore draft').onPress);
  assert.deepEqual(field().runs, runs);
  assert.equal(field().revision, 2);
  await g.fire(g.node((n) => n.title === 'Select all').onPress);
  assert.equal(field().command.selection.length, 5);
});
test('interactive drag diagnostic handles ordering and typed drops', async () => {
  const code = template('drag-diagnostics');
  const g = await withStore(code);
  assert.deepEqual(g.errors, []);
  const board = () => g.node((n) => n.type === 'transfer' && n.columns);
  await g.fire(
    board().onChange,
    board()
      .items.map((i: any) => i.id)
      .reverse(),
  );
  assert.equal(board().items[0].id, 'url');
  await g.fire(g.node((n) => n.type === 'transfer' && n.accept).onEvent, { phase: 'drop', payload: { kind: 'text', value: 'Hello' } });
  assert.ok(g.node((n) => n.value === 'text · Hello'));
});
test('HTML round trips styled line breaks and validates decoded link targets', async () => {
  const g = await withStore(`const html=host.ui.exportRich([{text:'a\\nb',bold:true}],'html');
  console.log(JSON.stringify(host.ui.importRich(html+'<a href="https://example.org/&quot;">bad</a>','html')))`);
  const runs = JSON.parse(g.logs[0]!);
  assert.equal(runs.find((r: { text: string }) => r.text === '\n').bold, true);
  assert.equal(runs.at(-1).link, undefined);
});
