import { transferCall, type TransferBridge } from '../src/transfer.ts';
import { headlessProgram } from '../src/headless.ts';
import { admit, callOptions, headless } from '../src/script.ts';
import { groups, denied, guestHtml, withSaved, limiter, parseEvent, visibleApps, WASM_SAMPLE } from '../src/core.ts';
import { MODULE, compile } from '../src/compile.ts';
import { parseZip, readAsset, zipApp } from '../src/pack.ts';
import { removeWorkspace, saveWorkspace } from '../src/workspaces.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';

import { fsApply } from '../src/fs.ts';
import { createEvents, type Sources } from '../src/events.ts';
import { notifyCall } from '../src/notify.ts';
import { parseUi } from '../src/ui-schema.ts';
import { collect } from '../src/npm.ts';
import { errorText } from '../src/logs.ts';
import { deviceCall, type Native } from '../src/device.ts';
import { netFetch } from '../src/net.ts';
import { secretCall } from '../src/secrets.ts';
import { createDialogs } from '../src/dialogs.ts';
import { findTarget, handoff, parseProgress } from '../src/run-sdk.ts';
import { interrupted, nextJob, viewJob } from '../src/jobs.ts';

import { runGuest, vaultOf, reply, notifierOf, runHost, dialogsOf, withStore } from './support/helpers.ts';

// Just enough DOM: a template yields the link and script tags of its HTML.
const runPage = async (files: Record<string, string>, code = '') => {
  const out: any[] = [],
    styles: string[] = [];
  const make = () => ({
    textContent: '',
    content: { querySelectorAll: () => [] as object[] },
    set innerHTML(html: string) {
      const tags = [...html.matchAll(/<(link)\b([^>]*)>|<(script)\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, link, linkAttrs, script, attrs = linkAttrs, text = '']) => ({
        localName: link ?? script,
        textContent: text,
        getAttribute: (n: string) => new RegExp(`\\b${n}="([^"]*)"`).exec(attrs!)?.[1] ?? null,
        replaceWith: (s: { textContent: string }) => void styles.push(s.textContent),
        remove: () => {},
      }));
      this.content = { querySelectorAll: () => tags };
    },
  });
  const document = { createElement: make, head: { appendChild: (e: object) => e }, body: { appendChild: () => {} } };
  const window: any = { ReactNativeWebView: { postMessage: (s: string) => out.push(JSON.parse(s)) } };
  // In a browser window is the global object.
  const context: any = { window, document, setInterval: () => 0 };
  window.setInterval = context.setInterval;
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code, files))![1]!, context);
  await new Promise((r) => setTimeout(r, 20));
  return { out, styles, context };
};
test('bridge drops off-contract messages', () => {
  for (const bad of ['x', 'null', '{"method":"eval"}', '{"method":"storage.get","id":"1;alert()","key":"a"}', 'a'.repeat(100_001)]) assert.equal(parseEvent(bad), null);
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
test('runtime errors report the line in the mini-app source', async () => {
  const sent: any[] = [];
  const window = { ReactNativeWebView: { postMessage: (m: string) => sent.push(JSON.parse(m)) } };
  new Function('window', 'setInterval', guestHtml('console.warn(1);\nnull.x;').split('<script>')[1]!.split('</script>')[0]!)(window, () => 0);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(sent[0].level, 'warn');
  assert.equal(sent[1].line, 2);
});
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
test('host.wasm names a missing file; unknown methods are dropped', async () => {
  assert.match((await runGuest("await host.wasm('x.wasm')")).text, /No \.wasm file: x\.wasm/);
  assert.equal(parseEvent('{"method":"fs.format","id":1,"key":""}'), null);
});
test('subscriptions open once, stop on clear, even mid-start', async () => {
  let started = 0,
    stopped = 0;
  const got: unknown[] = [];
  let send = (_: unknown) => {};
  const source = (emit: (d: unknown) => void) => {
    started++;
    send = emit;
    return () => void stopped++;
  };
  const sources: Sources = {
    appstate: source,
    theme: source,
    location: async () => {
      throw new Error('off');
    },
    notification: source,
  };
  const events = createEvents(sources, (_, d) => got.push(d));
  await Promise.all([events.on('theme'), events.on('theme')]);
  send(1);
  events.clear();
  send(2);
  assert.deepEqual([started, stopped, got], [1, 1, [1]]);
  const late = events.on('appstate');
  events.clear();
  await late;
  assert.equal(stopped, 2);
  await assert.rejects(events.on('location'), /off/);
  await assert.rejects(events.on('constructor'), /Events:/);
  assert.equal(denied({ storage: false }, 'events.on', 'notification'), 'Notifications permission not granted');
});
test('guest handlers receive events until unsubscribed', async () => {
  const out: any[] = [];
  const window: any = {};
  window.ReactNativeWebView = {
    postMessage: (s: string) => {
      const m = JSON.parse(s);
      if (!m.id) return out.push(m);
      queueMicrotask(() => window.__reply(m.id, true, null));
    },
  };
  const code = "const off = await host.on('theme', (t) => { console.log(t); off(); });";
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, setInterval: () => 0 });
  await new Promise((r) => setTimeout(r, 20));
  window.__emit('theme', 'dark');
  window.__emit('theme', 'light');
  assert.deepEqual(
    out.filter((m) => m.method === 'log').map((m) => m.text),
    ['dark'],
  );
});
test('pages load their own css and scripts, in order, and nothing else', async () => {
  const good = await runPage(
    {
      'web/index.html': '<link rel="stylesheet" href="a.css"><script src="../lib.js"></script><script>window.n += 1;</script>',
      'web/a.css': 'b{}',
      'lib.js': 'window.n = 1;',
    },
    'return window.n',
  );
  assert.deepEqual(good.styles, ['b{}']);
  assert.equal(good.out.at(-1).result, '2');
  for (const url of ['nope.js', 'https://evil.com/x.js', '//evil.com/x.js', 'constructor']) {
    const bad = await runPage({ 'index.html': `<script src="${url}"></script>` });
    assert.equal(bad.out.find((m) => m.method === 'error').text, `index.html: File not found: ${url}`);
  }
  const thrown = await runPage({ 'index.html': '<script src="x.js"></script>', 'x.js': 'null.y' });
  assert.equal(thrown.out.find((m) => m.method === 'error').file, 'x.js');
});
test('handlers stay in the guest, state redraws once, stale ids are dropped', async () => {
  const sent: any[] = [],
    logs: string[] = [];
  const window: any = {};
  window.ReactNativeWebView = {
    postMessage: (s: string) => {
      const m = JSON.parse(s);
      if (m.method === 'log') logs.push(m.text);
      if (!m.id) return;
      sent.push(parseUi(m.value));
      queueMicrotask(() => window.__reply(m.id, true, null));
    },
  };
  const code = "await host.ui.mount({ n: 0 }, (s, set) => ({ type: 'button', title: String(s.n), onPress: () => { set({ n: s.n + 1 }); set({}); } }));";
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, setInterval: () => 0 });
  const tick = () => new Promise((r) => setTimeout(r, 10));
  await tick();
  const first = sent[0].onPress;
  window.__ui(first);
  await tick();
  window.__ui(first);
  await tick(); // previous render's id still works
  window.__ui('nope');
  await tick();
  assert.deepEqual(
    sent.map((n) => n.title),
    ['0', '1', '2'],
  );
  for (let i = 0; i < 6; i++) {
    window.__ui(first);
    await tick();
  } // 8th render drops the first ids
  const count = sent.length;
  window.__ui(first);
  await tick();
  assert.equal(sent.length, count);
});
test('an error inside a required file reports that file and its line', async () => {
  const sent: any[] = [];
  const window = { ReactNativeWebView: { postMessage: (m: string) => sent.push(JSON.parse(m)) } };
  // WebKit puts sourceURL and line on the error; the wrapper adds two lines.
  const lib = "// a\n// b\nthrow Object.assign(new Error('x'), { sourceURL: 'lib.js', line: 5 });";
  new Function('window', 'setInterval', guestHtml("require('./lib');", { 'lib.js': lib }).split('<script>')[1]!.split('</script>')[0]!)(window, () => 0);
  await new Promise((r) => setTimeout(r, 20));
  const error = sent.find((m) => m.method === 'error');
  assert.equal(error.file, 'lib.js');
  assert.equal(error.line, 3);
});
test('sdk modules queue writes, format values and yield to packaged files', async () => {
  const code = `const c = require('sdk/store').collection('k'); const f = require('sdk/format');
await Promise.all([c.add({}), c.add({}), c.add({})]);
await c.remove(2); await c.add({});
console.log((await c.all()).map(x => x.id).join(), f.plural(1, 'tap'), f.bytes(1500), f.ago(0, 7200000));`;
  const g = await withStore(code);
  assert.deepEqual([g.logs, g.errors], [['1,3,4 1 tap 1.5 KB 2 hours ago'], []]);
  const own = await withStore("console.log(require('sdk/format').x)", new Map(), { 'sdk/format.js': "exports.x = 'mine'" });
  assert.deepEqual(own.logs, ['mine']);
});
test('module syntax is found after code on one line, not in ordinary text', () => {
  for (const yes of ['export default 1', 'function f() {} export { f };', 'const a = 1; import x from "y";']) assert.equal(MODULE.test(yes), true, yes);
  for (const no of ['const exported = 1;', 'say("a; import this");', 'a(); importer();']) assert.equal(MODULE.test(no), false, no);
});
test('an unedited Home is not stored, a #folder is selectable, and wasm needs version 1', () => {
  const lib = saveWorkspace({ grid: false } as any, { id: 'w', name: 'W' }) as any;
  assert.deepEqual(
    lib.workspaces.map((w: any) => w.id),
    ['w'],
  );
  assert.equal((removeWorkspace(lib, 'w') as any).workspaces.length, 0);
  const apps = [
    { id: 'a', name: 'a', code: '', storage: false, folder: '#x' },
    { id: 'b', name: 'b', code: '', storage: false, tags: ['x'] },
  ];
  assert.deepEqual(groups(apps), ['#x']);
  assert.equal(visibleApps(apps, '', false, '#x').length, 2);
  assert.throws(() => readAsset('a.wasm', new Uint8Array([0, 97, 115, 109])), /WebAssembly/);
});
test('require() in comments and strings downloads nothing', async () => {
  const code = `// require('a')\n/* require('b') */\nconst s = "require('c')", t = \`require('d')\`, u = 'http://x'; require('real')`;
  const out = await collect(code, {}, async () => '');
  assert.deepEqual(Object.keys(out.alias), ['real']);
});
test('rejected host calls carry a code', () => {
  assert.throws(() => fsApply({}, 'fs.read', '../x'), { code: 'invalid' });
  assert.throws(() => fsApply({}, 'fs.write', 'a', 'x'.repeat(2_000_000)), { code: 'limit' });
  assert.ok(guestHtml('').includes("code: code || 'failed'"));
});
test('progress coalesces, input reaches the guest, targets are exact', async () => {
  const code = "host.run.progress(0.1); await host.run.progress(0.9, 'Nearly'); console.info(host.run.input); return host.run.input;";
  assert.equal((await runHost({ id: 'r', name: 'r', code, storage: false })).result, 'null');
  assert.match(guestHtml('', {}, undefined, '</script>'), /input: "\\u003c\/script>"/);
  assert.deepEqual(parseProgress({ value: 0.9 }), { value: 0.9, label: '' });
  assert.equal(parseProgress({ value: null }), null);
  assert.throws(() => parseProgress({ value: 2 }), { code: 'invalid' });
  const apps = [
    { id: 'a', name: 'One' },
    { id: 'b', name: 'Two' },
  ];
  assert.equal(findTarget(apps, ' two ', 'a').id, 'b');
  assert.throws(() => findTarget(apps, 'One', 'a'), { code: 'invalid' });
  handoff.set('b', 'x');
  assert.deepEqual([handoff.take('b'), handoff.take('b')], ['x', null]);
});
test('import() is compiled, members named import are not', () => {
  assert.match(compile("return await import('./a.js')").code, /require\('\.\/a\.js'\)/);
  assert.equal(compile('return host.import(1)').code, 'return host.import(1)');
});
test('script calls refuse recursion, depth, load and non-scripts', () => {
  const apps = [
    { id: 'a', name: 'A' },
    { id: 's', name: 'S', kind: 'script' },
  ];
  assert.equal(admit(apps, 's', ['a'], 0, 0).id, 's');
  assert.throws(() => admit(apps, 'S', ['a', 's'], 0, 0), /Recursive/);
  assert.throws(() => admit(apps, 'S', ['a', 'b', 'c', 'd'], 0, 0), /deep/);
  assert.throws(() => admit(apps, 'S', ['a'], 4, 0), /already running/);
  assert.throws(() => admit(apps, 'S', ['a'], 0, 20), /at most/);
  assert.throws(() => admit(apps, 'A', ['x'], 0, 0), /not a script/);
  assert.deepEqual(callOptions(undefined), { input: null, timeout: 10_000 });
  assert.throws(() => callOptions({ timeout: 30_001 }), /timeout/);
  assert.equal(denied({ storage: true }, 'run.call'), 'Run scripts permission not granted');
  assert.equal(denied({ storage: false, scripts: true }, 'run.call'), null);
  assert.ok(headless('ui.alert') && headless('run.open') && !headless('run.call'));
});
test('a guest calls scripts, keeps state and reports a structured result', async () => {
  const guest = async (code: string, options: Parameters<typeof guestHtml>[4], restart?: unknown) => {
    const sent: any[] = [];
    const window: any = {
      ReactNativeWebView: {
        postMessage: (s: string) => {
          const m = JSON.parse(s);
          sent.push(m);
          if (m.id) queueMicrotask(() => window.__reply(m.id, true, m.method === 'run.call' ? { status: 'ok', result: m.value.input } : null));
        },
      },
    };
    const html = guestHtml(code, {}, undefined, null, options);
    vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(restart === undefined ? html : withSaved(html, restart))![1]!, {
      window,
      AbortController,
      setInterval: () => 0,
      document: {},
    });
    await new Promise((r) => setTimeout(r, 20));
    return sent;
  };
  const sent = await guest("await host.run.save(1); const o = await host.run.call('S', { input: [host.run.saved] }); return o;", { report: true, saved: '$& </script>' });
  assert.deepEqual(
    sent.map((m) => m.method),
    ['run.save', 'run.call', 'done'],
  );
  assert.deepEqual(JSON.parse(sent[2].json), { status: 'ok', result: ['$& </script>'] });
  assert.equal((await guest('return host.run.saved', {}, "new $' value"))[0].result, "new $' value");
  assert.equal(parseEvent(JSON.stringify(sent[2]))?.method, 'done');
});
test('console shows errors, undefined and maps; folders resolve to index', async () => {
  const log = await runGuest("console.log(new Error('boom'), undefined, new Map([[1, 2]])); return require('./lib')", { 'lib/index.js': "module.exports = 'i'" });
  assert.equal(log.result, 'i');
  const sent = await runGuest("console.log(new Error('boom'), undefined, new Map([[1, 2]]))");
  assert.equal(sent.method, 'done');
  assert.equal((await runGuest("return { e: new TypeError('x') }")).result, '{"e":"TypeError: x"}');
  assert.match((await runGuest("require('./a')", { 'a.js': "require('./gone')" })).text, /gone \(from a\.js\)/);
  assert.match((await runGuest("await host.wasm('./bad.wasm')", { 'bad.wasm': 'AAAA' })).text, /^bad\.wasm: /);
});
test('syntax errors name the file and the right line', () => {
  assert.throws(() => compile('1', { 'x.tsx': 'const a = <View>\n  <Text>hi</Text>\n</View>;\nconst b = );\n' }), /x\.tsx: .*\(4:/);
  assert.throws(() => compile('const a = 1;\nconst b = );\n'), /main\.js: .*\(2:/);
});
test('errors carry a code and a trace through packaged files', async () => {
  const files = { 'a.js': "exports.go = () =>\n  require('./b')();", 'b.js': "module.exports = () => {\n\n  throw Object.assign(new Error('boom'), { code: 'invalid' });\n};" };
  const sent = await runGuest("require('./a').go()", files);
  const e = parseEvent(JSON.stringify(sent)) as Extract<ReturnType<typeof parseEvent>, { method: 'error' }>;
  assert.deepEqual(e!.trace, ['b.js:3', 'a.js:2']);
  assert.equal(errorText({ ...e!, file: 'b.js', line: 3 }), 'b.js:3: boom [invalid]\n  at a.js:2');
});
test('bad arguments and cancellation reject with a documented code, and the next call works', async () => {
  const code = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
  const native = {} as Native;
  const notifier = notifierOf();
  await assert.rejects(async () => fsApply({}, 'fs.read', '/x'), code('invalid'));
  await assert.rejects(secretCall(vaultOf(), 'a', 'secrets.set', 'n', 1), code('invalid'));
  await assert.rejects(async () => deviceCall(native, 'clipboard.write', '', ''), code('invalid'));
  await assert.rejects(async () => deviceCall(native, 'haptics.play', 'x'), code('invalid'));
  await assert.rejects(notifyCall(notifier, 'a', 'notify.schedule', 'n', {}), code('invalid'));
  await assert.rejects(notifyCall(notifierOf(new Set(), false), 'a', 'notify.schedule', 'n', { title: 't', seconds: 5 }), code('permission'));
  assert.throws(() => parseProgress({ value: 2 }), code('invalid'));
  const abort = new AbortController();
  const hang = () =>
    new Promise<never>((_, no) => {
      abort.signal.addEventListener('abort', () => no(new Error('aborted')));
    });
  const job = netFetch('https://a.com', {}, hang, abort);
  abort.abort();
  await assert.rejects(job, code('cancelled'));
  assert.equal((await netFetch('https://a.com', {}, async () => reply('https://a.com'), new AbortController())).status, 200);
  const dialogs = createDialogs(dialogsOf());
  await assert.rejects(dialogs('ui.choose', { title: 't', options: [] }), code('invalid'));
  assert.equal(await dialogs('ui.confirm', { message: 'm' }), true);
  assert.equal((await runGuest("try { await host.wasm('no.wasm') } catch (e) { return e.code }")).result, 'invalid');
});
test('runs share no globals and cannot replace the host', async () => {
  await runGuest('globalThis.leak = 1');
  assert.equal((await runGuest('return typeof globalThis.leak')).result, 'undefined');
  assert.equal((await runGuest('try { host.fs.read = 1 } catch {} return typeof host.fs.read')).result, 'function');
});
test('a page paints its own background, so its text never depends on what is behind it', () => {
  assert.match(guestHtml(''), /html\{background:var\(--host-bg\)/);
});
test('a failed render keeps the handlers of a newer one', async () => {
  const sent: any[] = [];
  const window: any = {};
  window.ReactNativeWebView = {
    postMessage: (s: string) => {
      const m = JSON.parse(s);
      if (m.id) sent.push(m);
    },
  };
  const code = `const tree = () => ({ type: 'button', title: 'b', onPress: () => host.haptics('light') });
host.ui.render(tree()).catch(() => {});
host.ui.render(tree());`;
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, setInterval: () => 0 });
  const tick = () => new Promise((r) => setTimeout(r, 10));
  await tick();
  const [first, second] = sent;
  window.__reply(first.id, false, 'no', 'invalid');
  await tick();
  window.__ui(second.value.root.onPress);
  await tick();
  assert.equal(sent.at(-1).method, 'haptics.play');
});
test('a job keeps its checkpoint, is interrupted when cut off, and is replaced once done', () => {
  const first = nextJob(null, 'job.save', { progress: 0.5, checkpoint: 3 }, 'a', 1);
  assert.equal(viewJob(first, 'a')?.status, 'running');
  assert.equal(viewJob(first, 'b')?.status, 'interrupted');
  const resumed = nextJob(interrupted(first), 'job.save', {}, 'b', 2);
  assert.deepEqual([resumed.id, resumed.progress, resumed.checkpoint, resumed.status], [first.id, 0.5, 3, 'running']);
  const done = nextJob(resumed, 'job.done', 'x', 'b', 3);
  assert.notEqual(nextJob(done, 'job.save', {}, 'b', 4).id, first.id);
  assert.throws(() => nextJob(null, 'job.save', { progress: 2 }, 'a', 1));
});
test('uploads check the URL, method and file before the bridge', async () => {
  const sent: string[] = [];
  const bridge = { upload: async (...a: unknown[]) => (sent.push(String(a[4])), 'id') } as unknown as TransferBridge;
  const call = (value: unknown, b = bridge) => transferCall(b, 'a', 'transfer.upload', 'f', value);
  assert.equal(await call({ url: 'https://a.com/x', body: 'hi' }), 'id');
  await assert.rejects(call({ url: 'ftp://b.com', body: 'hi' }), { code: 'invalid' });
  await assert.rejects(call({ url: 'https://a.com', body: null }), /No file/);
  await assert.rejects(call({ url: 'https://a.com', body: 'hi', method: 'GET' }), /POST or PUT/);
  await assert.rejects(call({ url: 'https://a.com', body: 'hi' }, {} as TransferBridge), /0\.70\.0/);
  assert.deepEqual(sent, ['hi']);
});
test('the headless program returns results, fetches, and refuses screen-only calls', async () => {
  const run = (code: string, input: string | null = null, ts = false) =>
    new Promise<[string, string]>((resolve) => {
      const native = {
        log: () => {},
        notify: () => {},
        timer: (ms: number, fn: () => void) => setTimeout(fn, ms),
        fetch: (raw: string, back: (r: string) => void) => back(JSON.stringify({ status: 200, headers: {}, body: JSON.stringify(JSON.parse(raw).url) })),
        done: (output: string, error: string) => resolve([output, error]),
      };
      (0, eval)(headlessProgram({ code, ts }))(native, input);
    });
  assert.deepEqual(await run('return host.run.input + "!"', 'hi'), ['hi!', '']);
  assert.deepEqual(await run("const r = await host.fetch('https://x'); return { url: await r.json() };"), ['{"url":"https://x"}', '']);
  assert.deepEqual(await run('const n: number = 2; return n;', null, true), ['2', '']);
  assert.match((await run("await host.ui.alert('x')"))[1], /host.ui.alert needs the app open/);
  assert.match((await run('return ('))[1], /main.js/);
});

test('one throwing unsubscribe cannot stop the rest of run cleanup', async () => {
  const received: string[] = [];
  const source = (emit: (v: string) => void) => () => {
    emit('late');
    throw Error('gone');
  };
  const events = createEvents(
    {
      theme: source,
      appstate: () => () => {
        received.push('closed');
      },
      location: source,
      notification: source,
    },
    (name) => received.push(name),
  );
  await events.on('theme');
  await events.on('appstate');
  events.clear();
  events.clear();
  assert.deepEqual(received, ['closed']);
});
test('worker construction releases the blob URL even on failure', async () => {
  const released: string[] = [];
  const source = guestHtml("host.worker('worker.js')", { 'worker.js': '0' });
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(source)![1]!, {
    window: { ReactNativeWebView: { postMessage() {} } },
    Blob,
    setInterval: () => 0,
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL: (url: string) => released.push(url) },
    Worker: class {
      constructor() {
        throw Error('unavailable');
      }
    },
  });
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(released, ['blob:test']);
});
test('oversized guest errors reach the host within the event envelope', async () => {
  const event = await runGuest("throw Error('x'.repeat(120000))");
  assert.equal(parseEvent(JSON.stringify(event))?.method, 'error');
});
