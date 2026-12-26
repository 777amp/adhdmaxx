import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { copyApp, guestHtml, limiter, newId, parseEvent, parseImport, visibleApps, WASM_SAMPLE } from '../src/core.ts';
import { compile } from '../src/compile.ts';
import { parseZip, zipApp } from '../src/pack.ts';

test('bridge drops off-contract messages', () => {
  for (const bad of ['x', 'null', '{"method":"eval"}', '{"method":"storage.get","id":"1;alert()","key":"a"}', 'a'.repeat(100_001)])
    assert.equal(parseEvent(bad), null);
  assert.equal(parseEvent('{"method":"storage.get","id":1,"key":"a"}')?.method, 'storage.get');
});

test('guest code cannot break out and the script parses', () => {
  const html = guestHtml('</script><b>');
  assert.equal(html.split('</script>').length, 2);
  new Function(html.split('<script>')[1]!.split('</script>')[0]!);
});

test('limiter caps a burst and resets', () => {
  const allow = limiter(2);
  assert.deepEqual([1000, 1001, 1002, 2000].map(allow), [true, true, false, true]);
});

test('a copy gets a new id and no storage permission', () => {
  const [, copy] = copyApp([{ id: 'a', name: 'A', code: '1', storage: true }], 'a', 'b');
  assert.deepEqual(copy, { id: 'b', name: 'A copy', code: '1', storage: false });
});

test('search filters and sort leaves the stored order alone', () => {
  const apps = ['beta', 'Alpha'].map((name) => ({ id: name, name, code: '', storage: false }));
  assert.deepEqual(visibleApps(apps, '', true).map((a) => a.name), ['Alpha', 'beta']);
  assert.deepEqual(visibleApps(apps, ' ALP', false).map((a) => a.name), ['Alpha']);
  assert.equal(apps[0]!.name, 'beta');
});

test('import accepts scripts and v1 packages only', () => {
  assert.deepEqual(parseImport('a.js', '1'), { name: 'a', code: '1' });
  assert.deepEqual(parseImport('p.json', '{"manifest":1,"name":"P","code":"2","storage":true}'), { name: 'P', code: '2' });
  assert.throws(() => parseImport('p.json', '{"manifest":2,"name":"P","code":""}'));
  assert.throws(() => parseImport('a.py', ''));
});

test('pinned apps come first and ids do not repeat', () => {
  const apps = [{ id: 'a', name: 'A', code: '', storage: false }, { id: 'b', name: 'B', code: '', storage: false, pinned: true }];
  assert.deepEqual(visibleApps(apps, '', true).map((a) => a.id), ['b', 'a']);
  assert.equal(new Set(Array.from({ length: 100 }, newId)).size, 100);
});

test('runtime errors report the line in the mini-app source', async () => {
  const sent: any[] = [];
  const window = { ReactNativeWebView: { postMessage: (m: string) => sent.push(JSON.parse(m)) } };
  new Function('window', 'setInterval', guestHtml('console.warn(1);\nnull.x;').split('<script>')[1]!.split('</script>')[0]!)(window, () => 0);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(sent[0].level, 'warn');
  assert.equal(sent[1].line, 2);
});

test('zip packages round trip and reject unsafe paths', () => {
  const app = { name: 'A', code: 'console.log(1)', files: { 'ui/a.css': 'b{}' }, folder: 'F', tags: ['t'] };
  assert.deepEqual(parseZip(zipApp(app)), app);
  assert.throws(() => parseZip(zipApp({ ...app, files: { '../x.js': '' } })), /not allowed/);
  assert.throws(() => parseZip(zipApp({ ...app, files: { 'big.json': ' '.repeat(600_000) } })), /too large/);
});

test('groups filter and guest assets are escaped', () => {
  const apps = [{ id: '1', name: 'A', code: '', storage: false, folder: 'F', tags: ['t'] }, { id: '2', name: 'B', code: '', storage: false }];
  for (const g of ['F', '#t']) assert.deepEqual(visibleApps(apps, '', false, g).map((a) => a.id), ['1']);
  assert.ok(!guestHtml('', { 'a.html': '</script><b>' }).includes('</script><b>'));
});

const runGuest = async (code: string, files: Record<string, string> = {}) => {
  const out: any[] = [];
  const js = /<script>([\s\S]*)<\/script>/.exec(guestHtml(code, files))![1]!;
  const window = { ReactNativeWebView: { postMessage: (s: string) => out.push(JSON.parse(s)) } };
  vm.runInNewContext(js, { window, setInterval: () => 0, WebAssembly });
  await new Promise((r) => setTimeout(r, 20));
  return out.at(-1);
};

test('guest returns results and loads modules', async () => {
  const files = { 'lib/a.js': "module.exports = require('./b') + require('../c.json').n", 'lib/b.js': 'exports.x = 0; module.exports = 1', 'c.json': '{"n":2}' };
  assert.deepEqual(await runGuest("return require('./lib/a')", files), { method: 'done', result: '3' });
  assert.match((await runGuest("require('nope')")).text, /Module not found/);
  const bad = await runGuest("require('x')", { 'x.js': 'null.y' });
  assert.deepEqual([bad.name, bad.file, bad.line], ['TypeError', 'x.js', undefined]);
});

test('TypeScript compiles, imports modules and keeps lines; WASM runs in the sample', async () => {
  const ts = compile("import { two } from './a'\nconst n: number = two\nreturn n + 1", { 'a.ts': 'export const two: number = 2' }, true);
  assert.equal(ts.code.split('\n').length, 3);
  assert.deepEqual(await runGuest(ts.code, ts.files), { method: 'done', result: '3' });
  assert.throws(() => compile('const = 1', {}, true), /main\.ts/);
  assert.deepEqual(await runGuest(WASM_SAMPLE), { method: 'done', result: '5' });
  assert.equal(parseZip(zipApp({ name: 'T', code: '', ts: true })).ts, true);
});
