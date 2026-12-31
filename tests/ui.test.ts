import { moveItems } from '../src/reorder.ts';
import { headless, keepLog, orphaned } from '../src/script.ts';
import { guestHtml, parseEvent } from '../src/core.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { CONTROL_LABEL, isRevealTap, keyboardOverlap, runChrome, trackTap } from '../src/layout.ts';
import { parseUi } from '../src/ui-schema.ts';
import { outline, warnings } from '../src/ui-diagnostics.ts';
import { echoed, popped } from '../src/ui-state.ts';
import { createDialogs } from '../src/dialogs.ts';
import { CHECKS } from '../src/testing.ts';
import { placeBubble, targetFor } from '../src/hint.ts';
import { dark } from '../src/theme.ts';
import { runHost, dialogsOf, guest } from './support/helpers.ts';

const FORM_APP = `await host.ui.mount({ name: '', news: false, count: 1, color: '', saved: '' }, (s, set) => ({ type: 'column', gap: 12, children: [
  { type: 'input', label: 'Name', placeholder: 'Your name', value: s.name, onChange: (name) => set({ name }) },
  { type: 'toggle', title: 'News', value: s.news, onChange: (news) => set({ news }) },
  { type: 'stepper', title: 'Count', value: s.count, min: 0, max: 5, onChange: (count) => set({ count }) },
  { type: 'picker', title: 'Color', value: s.color, options: ['Red', 'Blue'], onChange: (color) => set({ color }) },
  { type: 'button', title: 'Save', onPress: () => set({ saved: [s.name, s.news ? 'on' : 'off', s.count, s.color].join(', ') }) },
  { type: 'text', value: s.saved },
] }));
return 'ready';`;
const NAV_APP = `const names = ['Home', 'Detail', 'Deeper'];
await host.ui.mount({ depth: 1 }, (s, set) => ({ type: 'navigation', onBack: () => set((now) => ({ depth: Math.max(1, now.depth - 1) })),
  children: names.slice(0, s.depth).map((title, i) => ({ type: 'screen', title, children: [
    { type: 'text', value: title, style: 'title' },
    ...(i < 2 ? [{ type: 'button', title: i ? 'Deeper' : 'Open', onPress: () => set({ depth: i + 2 }) }] : []),
  ] })) }));
return 'ready';`;
test('pages get theme colors and safe areas; keyboard overlap is bounded', () => {
  const html = guestHtml('');
  for (const part of ['viewport-fit=cover', 'prefers-color-scheme:dark', '--host-tint', 'safe-area-inset-bottom']) assert.ok(html.includes(part), part);
  assert.equal(keyboardOverlap(100, 700, 500), 300);
  assert.equal(keyboardOverlap(100, 700, 844), 0);
  assert.equal(keyboardOverlap(600, 100, 500), 100);
  for (const { app } of CHECKS) if (app) new Function(/<script>([\s\S]*)<\/script>/.exec(guestHtml(app.code, app.files))![1]!);
});
test('UI trees: known components and props only, within limits', () => {
  const ui = (root: unknown) => parseUi({ version: 1, root });
  const tree = { type: 'column', gap: 8, children: [{ type: 'text', value: 'a' }] };
  assert.deepEqual(ui(tree), tree);
  const bad: [unknown, RegExp][] = [
    [null, /Expected a component/],
    [{ type: 'constructor' }, /Unknown component/],
    [{ type: 'text' }, /needs 'value'/],
    [{ type: 'text', value: 'a', onPress: 'x' }, /has no 'onPress'/],
    [{ type: 'column', gap: null }, /gap must be/],
    [{ type: 'divider', children: [] }, /children/],
    [{ type: 'image', src: 'https://evil.com/a.png' }, /data: URL/],
    [{ type: 'row', children: [tree, { type: 'icon', name: 'A B' }] }, /root\.children\[1\]/],
    [{ type: 'column', children: Array(500).fill({ type: 'divider' }) }, /More than 500/],
  ];
  for (const [root, why] of bad) assert.throws(() => ui(root), why);
  let deep: object = { type: 'divider' };
  for (let i = 0; i < 10; i++) deep = { type: 'column', children: [deep] };
  assert.throws(() => ui(deep), /Deeper/);
  assert.throws(() => parseUi({ version: 2, root: tree }), /version/);
});
test('only UI messages may be large', () => {
  const big = (method: string) => JSON.stringify({ id: 1, method, key: '', value: 'x'.repeat(200_000) });
  assert.equal(parseEvent(big('ui.render'))?.method, 'ui.render');
  assert.equal(parseEvent(big('notify.schedule')), null);
  assert.equal(parseEvent(big('clipboard.write'))?.method, 'clipboard.write');
});
test('menus and sheets are validated', () => {
  const ui = (root: unknown) => parseUi({ version: 1, root });
  assert.throws(() => ui({ type: 'button', title: 'a', onPress: 'alert(1)' }), /onPress must be a function/);
  assert.throws(() => ui({ type: 'menu', title: 'a', items: [{ title: 'b', onPress: 'h1', run: 1 }] }), /items must be/);
  assert.throws(() => ui({ type: 'sheet', open: true }), /needs 'onClose'/);
});
test('a tap outside a field closes the keyboard; a scroll does not', () => {
  const on: Record<string, (e: unknown) => void> = {};
  let blurred = 0;
  const window: any = { ReactNativeWebView: { postMessage: () => {} } };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(''))![1]!, {
    window,
    AbortController,
    setInterval: () => 0,
    document: { activeElement: { blur: () => blurred++ } },
    addEventListener: (n: string, f: (e: unknown) => void) => {
      on[n] = f;
    },
  });
  const touch = (y: number, field: boolean) => {
    on.touchstart!({ touches: [{ clientX: 0, clientY: 0 }] });
    on.touchend!({ changedTouches: [{ clientX: 0, clientY: y }], target: { closest: () => (field ? {} : null) } });
  };
  touch(0, false);
  touch(80, false);
  touch(0, true);
  assert.equal(blurred, 1);
});
test('the form test app collects every control value', async () => {
  const g = await guest(FORM_APP);
  const at = (i: number) => g.last().children[i];
  await g.fire(at(0).onChange, 'Ann');
  await g.fire(at(1).onChange, true);
  await g.fire(at(2).onChange, 3);
  await g.fire(at(3).onChange, 'Blue');
  await g.fire(at(4).onPress);
  assert.equal(at(5).value, 'Ann, on, 3, Blue');
});
test('the screens test app pushes and pops', async () => {
  const g = await guest(NAV_APP);
  await g.fire(g.last().children[0].children[1].onPress);
  assert.deepEqual(
    g.last().children.map((s: any) => s.title),
    ['Home', 'Detail'],
  );
  await g.fire(g.last().onBack);
  await g.fire(g.last().onBack);
  assert.equal(g.last().children.length, 1);
});
test('controls and navigation reject bad trees', () => {
  const ui = (root: unknown) => parseUi({ version: 1, root });
  const screen = { type: 'screen' };
  const nav = (children: unknown[]) => ({ type: 'navigation', onBack: 'h1', children });
  assert.ok(ui(nav([screen])));
  assert.throws(() => ui(screen), /only in navigation/);
  assert.throws(() => ui(nav([{ type: 'divider' }])), /holds screens/);
  assert.throws(() => ui(nav([])), /1 to 10/);
  assert.throws(() => ui(nav(Array(11).fill(screen))), /1 to 10/);
  assert.throws(() => ui({ type: 'column', children: [nav([screen])] }), /must be the root/);
  assert.throws(() => ui({ type: 'picker', title: 'a', options: [], onChange: 'h1' }), /options must be/);
  assert.throws(() => ui({ type: 'stepper', title: 'a', value: NaN, onChange: 'h1' }), /value must be/);
  assert.throws(() => ui({ type: 'toggle', title: 'a', value: 'yes', onChange: 'h1' }), /value must be/);
});
test('echoes keep newer input, guest changes win, a pop counts once', () => {
  const sent = ['a', 'ab', 'abc'];
  assert.equal(echoed(sent, 'ab'), true);
  assert.deepEqual(sent, ['abc']);
  assert.equal(echoed(sent, ''), false);
  assert.deepEqual(sent, []);
  assert.equal(popped(3, 0, 2), 1);
  assert.equal(popped(3, 1, 2), 1); // already gone
  assert.equal(popped(3, 0, 2, 5), 2); // the first screen stays
});
test('diagnostics suggest names, warn and outline', () => {
  const ui = (root: unknown) => parseUi({ version: 1, root });
  assert.throws(() => ui({ type: 'buton' }), /did you mean 'button'/);
  assert.throws(() => ui({ type: 'button', title: 'a', onpress: 'h1' }), /did you mean 'onPress'/);
  assert.throws(() => ui({ type: 'zzzzzzzz' }), /Unknown component 'zzzzzzzz' at root/);
  const tree = ui({
    type: 'column',
    children: [
      { type: 'input', value: 'a' },
      { type: 'picker', title: 'p', value: 'c', options: ['a'], onChange: 'h1' },
      { type: 'stepper', title: 's', value: 9, max: 5, onChange: 'h2' },
    ],
  });
  assert.equal(warnings(tree).length, 3);
  assert.match(warnings(tree)[0]!, /onChange.*root\.children\[0\]/);
  assert.match(outline(tree), /4\/500 components, depth 2\/10\ncolumn\n {2}input/);
});
test('an oversized tree rejects instead of hanging', async () => {
  const logs: string[] = [];
  const window: any = {
    ReactNativeWebView: {
      postMessage: (s: string) => {
        const m = JSON.parse(s);
        if (m.method === 'log') logs.push(m.text);
      },
    },
  };
  const code = "await host.ui.render({ type: 'text', value: 'x'.repeat(3000000) }).catch((e) => console.log(e.message));";
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, setInterval: () => 0 });
  await new Promise((r) => setTimeout(r, 30));
  assert.match(logs.join(), /too large/);
});
test('control labels keep their width inside a row', () => {
  assert.deepEqual(CONTROL_LABEL, { flexGrow: 1, flexShrink: 1 }); // no flexBasis 0
});
test('a running app has no chrome unless chosen, revealed or broken', () => {
  assert.deepEqual(runChrome({}), { header: false, tools: false, exit: false });
  assert.deepEqual(runChrome({ topBar: true }), { header: true, tools: false, exit: false });
  assert.equal(runChrome({ dev: true, broken: true }).header, false);
  assert.equal(runChrome({ broken: true }).header, false);
  assert.deepEqual(runChrome({ dev: true, revealed: true }), { header: true, tools: true, exit: false });
  assert.equal(runChrome({ revealed: true }).exit, true);
});
test('only a short two-finger tap reveals the bar', () => {
  const at = (timestamp: number, ...points: number[]) => ({ timestamp, touches: points.map((pageX) => ({ pageX, pageY: 0 })) });
  const two = trackTap(trackTap(null, at(0, 10)), at(20, 10, 200));
  assert.equal(isRevealTap(two, 150), true);
  assert.equal(isRevealTap(two, 900), false);
  assert.equal(isRevealTap(trackTap(null, at(0, 10)), 100), false);
  assert.equal(isRevealTap(trackTap(trackTap(trackTap(null, at(0, 10)), at(50, 90)), at(60, 90, 200)), 100), false); // a scroll first
});
test('HTML mini-apps share the native dark palette', () => {
  const html = guestHtml('');
  for (const key of ['bg', 'text', 'accent', 'danger'] as const) assert.ok(html.includes(dark[key].toLowerCase()), key);
});
test('dialogs resolve through the guest and reject bad input', async () => {
  const code = "return [await host.ui.confirm('a'), await host.ui.choose('b', ['Red', 'Blue']), await host.ui.prompt('c', { value: 'Sam' })].join(' ');";
  const app = { id: 'd', name: 'd', code, storage: false };
  assert.equal((await runHost(app)).result, 'true Blue Sam');
  const call = createDialogs({ ...dialogsOf(), choose: async () => -1 });
  assert.equal(await call('ui.choose', { title: 'a', options: ['x'] }), null);
  await assert.rejects(call('ui.alert', {}), { code: 'invalid' });
  await assert.rejects(call('ui.choose', { title: 'a', options: [] }), { code: 'invalid' });
});
test('dialogs open one at a time and cannot loop', async () => {
  let time = 10_000;
  const call = createDialogs(dialogsOf(), () => time);
  const first = call('ui.alert', { message: 'a' });
  await assert.rejects(call('ui.alert', { message: 'b' }), { code: 'limit' });
  await first;
  for (let i = 1; i < 5; i++) await call('ui.alert', { message: 'a' });
  await assert.rejects(call('ui.alert', { message: 'a' }), { code: 'limit' });
  time += 1001;
  assert.equal(await call('ui.alert', { message: 'a' }), null);
});
test('called scripts keep bounded logs, start no orphans and open no system UI', () => {
  const logs: string[] = [];
  for (let i = 0; i < 250; i++) keepLog(logs, String(i));
  assert.deepEqual([logs.length, logs[0], logs.at(-1)], [100, '150', '249']);
  assert.equal(orphaned(['app'], 'r1', new Set()), false);
  assert.equal(orphaned(['app', 's'], 'r1:2', new Set()), true);
  assert.equal(orphaned(['app', 's'], 'r1:2', new Set(['r1:2'])), false);
  for (const m of ['photos.pick', 'photos.take', 'share.text']) assert.ok(headless(m));
  assert.equal(headless('storage.get'), null);
});
test('hint bubbles pick the longest named target and never cover it', () => {
  assert.equal(targetFor('Tap Run again.', ['Run', 'Run again']), 'Run again');
  assert.equal(targetFor('Running now.', ['Run']), undefined);
  const screen = { width: 400, height: 800 };
  assert.equal(placeBubble({ x: 300, y: 50, width: 44, height: 44 }, screen).top, 102);
  assert.equal(placeBubble({ x: 0, y: 700, width: 44, height: 44 }, screen).bottom, 108);
});
test('context menus, sliders and progress are validated', () => {
  const ui = (root: unknown) => parseUi({ version: 1, root });
  assert.equal(ui({ type: 'contextMenu', items: [{ title: 'a', icon: 'pin', onPress: 'h1' }], children: [{ type: 'divider' }] }).type, 'contextMenu');
  assert.equal(ui({ type: 'slider', value: 0.5, onChange: 'h1' }).type, 'slider');
  assert.throws(() => ui({ type: 'progress', value: 2 }), /from 0 to 1/);
  assert.throws(() => ui({ type: 'menu', title: 'a', items: [{ title: 'b', onPress: 'h1', icon: 'Bad Icon' }] }), /items must be/);
});
test('charts and reorder are validated, and rows move like SwiftUI moves them', () => {
  const ui = (root: unknown) => parseUi({ version: 1, root });
  assert.equal(ui({ type: 'chart', data: [{ x: 'a', y: 1 }] }).type, 'chart');
  assert.throws(() => ui({ type: 'chart', data: [{ x: 'a', y: '1' }] }), /points/);
  assert.throws(() => ui({ type: 'reorder', items: ['a', 'a'], onChange: 'h1' }), /different/);
  assert.deepEqual(moveItems(['a', 'b', 'c'], [2], 0), ['c', 'a', 'b']);
  assert.deepEqual(moveItems(['a', 'b', 'c'], [0], 3), ['b', 'c', 'a']);
});
