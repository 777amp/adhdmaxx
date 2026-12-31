import { transferCall, type TransferBridge } from '../src/transfer.ts';
import { bluetoothCall, type BluetoothBridge } from '../src/bluetooth.ts';
import { sshCall } from '../src/ssh.ts';
import { mcpCall } from '../src/mcp.ts';
import { moveItems } from '../src/reorder.ts';
import { headlessProgram } from '../src/headless.ts';
import { gitCall } from '../src/git.ts';
import { networkCall, SERVICE_TYPES, type NetworkBridge } from '../src/network.ts';
import { parseOpened } from '../src/links.ts';
import { netSocket, netStream, type Socket } from '../src/stream.ts';
import { distribution } from '../tools/sdk.mts';
import { cryptoCall, releaseCrypto } from '../src/crypto.ts';
import { checkSql, dbCall, firstRun, type Db } from '../src/db.ts';
import { admit, callOptions, headless, keepLog, orphaned } from '../src/script.ts';
import {
  groups,
  patchApp,
  CAPABILITIES,
  copyApp,
  denied,
  guestHtml,
  unavailable,
  withSaved,
  limiter,
  newId,
  parseEvent,
  packageMeta,
  parseImport,
  visibleApps,
  fromTemplate,
  unsupported,
  WASM_SAMPLE,
  LOCKDOWN,
} from '../src/core.ts';
import { MODULE, compile } from '../src/compile.ts';
import { readCapped } from '../src/read-capped.ts';
import { wasmName, copyFile, copyFolder, fileTree, renameFile, checkFiles, decodeText, parseZip, readAsset, readPackage, zipApp } from '../src/pack.ts';
import { setMember, activeWorkspace, arrange, members, removeWorkspace, rows, saveWorkspace, workspaces, exportWorkspace, importWorkspace, repair, tiles, byKind } from '../src/workspaces.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { dataCall, prepare } from '../src/data-store.ts';
import { CALL_MAX } from '../src/limits.ts';
import { inspect, installInto, versionChange, validateSources, findInstalled, rollback, updateApp, updateSummary, permissionReview, uninstall } from '../src/install.ts';
import { byArea, judged, keepTiming, report, toggleMark, watchStall, type Timing } from '../src/report.ts';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { fsApply, storageApply } from '../src/fs.ts';
import { filterReference, REFERENCE } from '../src/reference.ts';
import { createEvents, type Sources } from '../src/events.ts';
import { clearNotifications, notifyCall, type Notifier } from '../src/notify.ts';
import { CONTROL_LABEL, isRevealTap, keyboardOverlap, runChrome, trackTap } from '../src/layout.ts';
import { parseUi } from '../src/ui-schema.ts';
import { outline, warnings } from '../src/ui-diagnostics.ts';
import { CDN, collect, urlFor } from '../src/npm.ts';
import { launcherCall } from '../src/launcher-sdk.ts';
import { compilePlace, filterLogs, errorText } from '../src/logs.ts';
import { autoIndent, editorPrefs, findAll, lineRange, newHistory, place, record, redo, replaceRanges, shift, undo, widest } from '../src/editor.ts';
import { mark, highlight, HIGHLIGHT_MAX } from '../src/highlight.ts';
import { echoed, popped } from '../src/ui-state.ts';
import { granted, grantKeys, requestable, revoke, withGrants } from '../src/permissions.ts';
import { deviceCall, type Native } from '../src/device.ts';
import { folderCall, MAX_ACTIVE_JOBS, releaseFolders, type FolderBridge, type Grant } from '../src/folders.ts';
import { netFetch, parseHosts } from '../src/net.ts';
import { clearSecrets, secretCall, type Vault } from '../src/secrets.ts';
import { createDialogs, type Dialogs } from '../src/dialogs.ts';
import { findTarget, handoff, parseProgress } from '../src/run-sdk.ts';
import { interrupted, nextJob, viewJob } from '../src/jobs.ts';
import { CHECKS, type Check } from '../src/testing.ts';
import { shelf } from '../src/library.ts';
import { asText, expandFileSelection, exportName, level, quoteName, zipFiles } from '../src/data-browse.ts';
import { FILE_COUNT_MAX, UNPACKED_MAX } from '../src/limits.ts';
import { shortcutScripts } from '../src/shortcuts.ts';
import { incoming, LINK_INPUT_MAX, linkTarget, parseLink, parseShare, runLink } from '../src/links.ts';
import { redirectSystemPath } from '../app/+native-intent.ts';
import { EXAMPLES, exampleZip, KIT, REACT, VAULT } from '../src/examples.ts';
import { complete } from '../src/complete.ts';
import { placeBubble, startIndex, targetFor } from '../src/hint.ts';
import { dark } from '../src/theme.ts';
import { moveTo, slotAt } from '../src/drag.ts';

const step = (list: { id: string; pinned?: boolean }[], id: string, by: number) => moveTo(list, id, list.findIndex((i) => i.id === id) + by).map((i) => i.id);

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

test('a copy gets a new id and no storage permission', () => {
  const [, copy] = copyApp([{ id: 'a', name: 'A', code: '1', storage: true }], 'a', 'b');
  assert.deepEqual(copy, {
    id: 'b',
    name: 'A copy',
    code: '1',
    storage: false,
    secrets: false,
    hosts: [],
    clipboard: false,
    photos: false,
    notify: false,
    folders: false,
    bluetooth: false,
    lan: false,
    location: false,
    launcher: false,
    scripts: false,
    shortcuts: false,
    links: false,
  });
});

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

test('import accepts scripts and v1 packages only', () => {
  assert.deepEqual(parseImport('a.js', '1'), { name: 'a', code: '1' });
  assert.deepEqual(parseImport('p.json', '{"manifest":1,"name":"P","code":"2","storage":true}'), { name: 'P', code: '2' });
  assert.throws(() => parseImport('p.json', '{"manifest":2,"name":"P","code":""}'));
  assert.throws(() => parseImport('a.py', ''));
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
  assert.throws(() => parseZip(zipApp({ ...app, files: { 'big.json': ' '.repeat(UNPACKED_MAX) } })), /too large/);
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

const runGuest = async (code: string, files: Record<string, string> = {}) => {
  const out: any[] = [];
  const js = /<script>([\s\S]*)<\/script>/.exec(guestHtml(code, files))![1]!;
  const window = { ReactNativeWebView: { postMessage: (s: string) => out.push(JSON.parse(s)) } };
  vm.runInNewContext(js, { window, setInterval: () => 0, WebAssembly, atob });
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

// Exports strip .zip files, so a missing ZIP fixture is built here. A real file still wins.
const zipped = (level: 0 | 6) =>
  zipSync(
    {
      'manifest.json': strToU8('{"manifest":1,"name":"Fixture","entry":"main.ts"}'),
      'main.ts': strToU8("import { add } from './lib/math';\nimport config from './data/config.json';\nconst wasm: any = await host.wasm('bin/add.wasm');\nreturn wasm.add(add(config.a, config.b), 0);"),
      'lib/math.ts': strToU8('export const add = (a: number, b: number): number => a + b;'),
      'data/config.json': strToU8('{"a":7,"b":8}'),
      'style.css': strToU8('body { margin: 0 }'),
      'bin/add.wasm': new Uint8Array(readFileSync(new URL('./fixtures/add.wasm', import.meta.url))),
    },
    { level },
  );
const BUILT: Record<string, () => Uint8Array> = {
  'project-stored.zip': () => zipped(0),
  'project-deflated.zip': () => zipped(6),
  'broken.zip': () => zipped(6).slice(0, 40),
};
const fixture = (name: string) => {
  const url = new URL(`./fixtures/${name}`, import.meta.url);
  return !existsSync(url) && BUILT[name] ? BUILT[name]() : new Uint8Array(readFileSync(url));
};

test('regression: editor import reads a ZIP as binary and restores the TS project', async () => {
  for (const name of ['project-stored.zip', 'project-deflated.zip']) {
    const asset = readAsset(name, fixture(name));
    assert.ok(asset.kind === 'app');
    const { code, files, ts } = asset.pack;
    assert.equal(ts, true);
    assert.deepEqual(Object.keys(files!).sort(), ['bin/add.wasm', 'data/config.json', 'lib/math.ts', 'style.css']);
    const built = compile(code, files, ts);
    // The guest has no DOM here, so the stylesheet is left out of the run.
    const { 'style.css': _, ...run } = built.files;
    assert.deepEqual(await runGuest(built.code, run), { method: 'done', result: '15' });
    assert.deepEqual(parseZip(zipApp(asset.pack)).files, files);
  }
});

test('regression: main.ts imports as the main source', () => {
  const asset = readAsset('main.ts', fixture('main.ts'));
  assert.ok(asset.kind === 'main' && asset.ts && asset.code.includes('answer'));
  assert.throws(() => checkFiles({ 'main.ts': '' }), /reserved/);
});

test('assets: .ts and .js stay text, .wasm stays binary, bad input is refused', () => {
  assert.equal(readAsset('util.ts', fixture('main.ts')).kind, 'file');
  assert.equal(readAsset('hello.js', fixture('hello.js')).kind, 'file');
  const wasm = readAsset('add.wasm', fixture('add.wasm'));
  assert.ok(wasm.kind === 'file' && atob(wasm.text).length === fixture('add.wasm').length);
  assert.throws(() => readAsset('fake.wasm', fixture('hello.js')), /WebAssembly/);
  assert.throws(() => decodeText('x.js', new Uint8Array([0xff, 0xfe, 0x41])), /UTF-8/);
  assert.throws(() => parseZip(fixture('broken.zip')), /valid ZIP/);
  assert.throws(() => parseZip(fixture('hello.js')), /valid ZIP/);
});

const vaultOf = (map = new Map<string, any>()): Vault => ({
  get: async (k) => map.get(k) ?? null,
  set: async (k, v) => void map.set(k, v),
  remove: async (k) => void map.delete(k),
  names: async (app) => map.get(app) ?? [],
  saveNames: async (app, names) => void map.set(app, names),
});
const reply = (url: string) => ({ status: 200, ok: true, url, headers: new Map(), text: async () => 'Example Domain' });

const notifierOf = (ids = new Set<string>(), granted = true): Notifier => ({
  permit: async () => granted,
  schedule: async (id) => void ids.add(id),
  cancel: async (id) => void ids.delete(id),
  pending: async () => [...ids],
});

const runHost = async (app: NonNullable<Check['app']>) => {
  const out: any[] = [];
  const window: any = {};
  const vault = vaultOf();
  let saved: Record<string, unknown> = {};
  let disk: Record<string, string> = {};
  let copied = '';
  const aborts = new Map<string, AbortController>();
  const notifier = notifierOf();
  const none = () => () => {};
  const events = createEvents({ appstate: none, theme: none, location: none, notification: none }, () => {});
  const native: Native = {
    location: async () => ({ latitude: 1, longitude: 2, accuracy: 3 }),
    readClipboard: async () => copied,
    writeClipboard: async (s) => {
      copied = s;
    },
    share: async () => false,
    shareFile: async () => true,
    info: () => ({ os: 'ios', version: '1.0' }),
    haptic: async () => {},
    photo: async () => ({ uri: 'data:,', width: 10, height: 10 }),
  };
  const dialogs = createDialogs(dialogsOf());
  window.ReactNativeWebView = {
    postMessage: (s: string) => {
      const m = parseEvent(s) as any;
      if (!m?.id) return out.push(JSON.parse(s));
      queueMicrotask(async () => {
        try {
          const never = unsupported(app, m.method);
          if (never) return window.__reply(m.id, false, never, 'unsupported');
          const refused = denied(app, m.method, m.key);
          if (refused) throw new Error(refused);
          if (m.method === 'ui.render') parseUi(m.value);
          if (m.method.startsWith('storage.')) {
            const { result, next } = storageApply(saved, m.method, m.key, m.value);
            saved = next ?? saved;
            return window.__reply(m.id, true, result);
          }
          if (m.method.startsWith('fs.')) {
            const { result, next } = fsApply(disk, m.method, m.key, m.value);
            disk = next ?? disk;
            return window.__reply(m.id, true, result);
          }
          if (m.method === 'net.abort') {
            aborts.get(m.key)?.abort();
            return window.__reply(m.id, true, null);
          }
          const abort = new AbortController();
          aborts.set(String(m.id), abort);
          const fetcher = async (url: string) => {
            await new Promise((done) => setTimeout(done));
            if (abort.signal.aborted) throw new Error('Aborted');
            return reply(url);
          };
          const result =
            m.method === 'net.fetch'
              ? await netFetch(m.key, m.value, fetcher, abort)
              : m.method.startsWith('secrets.')
                ? await secretCall(vault, app.id, m.method, m.key, m.value)
                : m.method.startsWith('notify.')
                  ? await notifyCall(notifier, app.id, m.method, m.key, m.value)
                  : m.method === 'ui.render'
                    ? null
                    : m.method === 'permissions.list'
                      ? grantKeys(app)
                      : m.method === 'permissions.request'
                        ? Object.assign(app, withGrants(app, [...grantKeys(app), m.key])) && true
                        : m.method === 'run.progress'
                          ? parseProgress(m.value) && null
                          : m.method.startsWith('ui.')
                            ? await dialogs(m.method, m.value)
                            : m.method === 'events.on'
                              ? await events.on(m.key)
                              : await deviceCall(native, m.method, m.key, m.value);
          window.__reply(m.id, true, result);
        } catch (e) {
          window.__reply(m.id, false, (e as Error).message, (e as { code?: string }).code ?? (denied(app, m.method, m.key) ? 'permission' : 'failed'));
        }
      });
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(compile(app.code, app.files, app.ts).code, compile(app.code, app.files, app.ts).files))![1]!, {
    atob,
    WebAssembly,
    window,
    AbortController,
    document: { createElement: () => ({ style: {} }), body: { append: () => {} } },
    setInterval: () => 0,
    setTimeout: (f: () => void) => queueMicrotask(f),
  });
  await new Promise((r) => setTimeout(r, 20));
  return out.at(-1);
};

const dialogsOf = (): Dialogs => ({
  alert: async () => {},
  confirm: async () => true,
  choose: async (_, options) => options.length - 1,
  prompt: async (_, __, value) => value,
  announce: () => {},
});

test('device checks give the result they promise', async () => {
  for (const { app, expect } of CHECKS) {
    if (!app || expect === undefined) continue;
    // Revoke checks describe the run after revoking.
    const run = revoke(app, ['location', 'clipboard']);
    const last = await runHost(run);
    assert.equal(last.result ?? last.text, expect);
  }
});

test('network reaches any host over http or https, without a permission', async () => {
  const run = (url: string) => netFetch(url, {}, async () => reply(url), new AbortController());
  for (const good of ['https://A.com/x?y', 'http://a.com', 'https://evil.com/']) assert.equal((await run(good)).status, 200);
  for (const bad of ['ftp://a.com', 'file:///etc/hosts', 'https://a.com@evil.com']) await assert.rejects(run(bad), { code: 'invalid' });
  assert.equal(denied({ storage: false }, 'net.fetch'), null);
});

test('secrets are scoped to one app and cleared with it', async () => {
  const map = new Map<string, any>();
  const vault = vaultOf(map);
  await secretCall(vault, 'a', 'secrets.set', 'k', 'v');
  assert.equal(await secretCall(vault, 'b', 'secrets.get', 'k'), null);
  await assert.rejects(secretCall(vault, 'a', 'secrets.get', '../k'), /names/);
  await clearSecrets(vault, 'a');
  assert.equal(await secretCall(vault, 'a', 'secrets.get', 'k'), null);
});

test('host.fs stays inside the app and within quota', () => {
  assert.throws(() => fsApply({}, 'fs.write', '../x', ''), /Bad file path/);
  assert.throws(() => fsApply({}, 'fs.write', 'a', 1), /string/);
  assert.throws(() => fsApply({}, 'fs.write', 'a', 'x'.repeat(1_000_001)), /quota/);
  assert.equal(fsApply({}, 'fs.read', 'constructor').result, null);
});

test('host.wasm names a missing file; unknown methods are dropped', async () => {
  assert.match((await runGuest("await host.wasm('x.wasm')")).text, /No \.wasm file: x\.wasm/);
  assert.equal(parseEvent('{"method":"fs.format","id":1,"key":""}'), null);
});

test('device calls validate input', async () => {
  const native = { haptic: async () => {} } as unknown as Native;
  await assert.rejects(deviceCall(native, 'haptics.play', 'boom'), /Haptic types/);
  await assert.rejects(deviceCall(native, 'clipboard.write', '', 1), /text/);
  await assert.rejects(deviceCall(native, 'share.text', '', ''), /text/);
});

test('the active roadmap pointer matches a file, case included', () => {
  const path = /Active roadmap: `?([^`\s]+\.md)/.exec(readFileSync('docs/ROADMAP.md', 'utf8'))?.[1] ?? '';
  const [dir, name] = [path.slice(0, path.lastIndexOf('/')), path.slice(path.lastIndexOf('/') + 1)];
  assert.ok(readdirSync('docs').includes(dir.slice('docs/'.length)));
  assert.ok(readdirSync(dir).includes(name), path);
});

test('every capability is typed and in the reference', () => {
  const types = readFileSync(new URL('../sdk/host.d.ts', import.meta.url), 'utf8');
  const calls = REFERENCE.flatMap((r) => r.calls.map(([call]) => call)).join(' ');
  for (const name of Object.keys(CAPABILITIES)) {
    const member = name === 'net' ? 'fetch' : name === 'events' ? 'on' : name;
    assert.match(types, new RegExp(`\\b${member}\\b`));
    assert.match(calls, new RegExp(`host\\.${member}\\b`));
  }
});

test('notifications are scoped, validated and capped per app', async () => {
  const ids = new Set(['b:x']);
  const n = notifierOf(ids);
  const ok = { title: 't', seconds: 5 };
  for (let i = 0; i < 20; i++) await notifyCall(n, 'a', 'notify.schedule', `n${i}`, ok);
  await assert.rejects(notifyCall(n, 'a', 'notify.schedule', 'more', ok), /Too many/);
  await notifyCall(n, 'a', 'notify.schedule', 'n0', ok);
  assert.deepEqual(await notifyCall(n, 'b', 'notify.list', ''), ['x']);
  await assert.rejects(notifyCall(n, 'a', 'notify.cancel', 'b:x'), /names/);
  await assert.rejects(notifyCall(n, 'a', 'notify.schedule', 'z', { title: 't', seconds: NaN }), /Seconds/);
  await assert.rejects(notifyCall(notifierOf(new Set(), false), 'a', 'notify.schedule', 'z', ok), /off/);
  await clearNotifications(n, 'a');
  assert.deepEqual([...ids], ['b:x']);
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

test('revoking removes only what was asked and keeps the app', () => {
  const app = { id: 'a', name: 'A', code: '1', storage: true, location: true, hosts: ['a.com'] };
  assert.deepEqual(
    granted(app).map((p) => p.key),
    ['storage', 'location', 'hosts'],
  );
  const less = revoke(app, ['hosts', 'location']);
  assert.deepEqual([less.storage, less.id, less.code], [true, 'a', '1']);
  assert.equal(denied(less, 'location.get'), 'Location permission not granted');
  assert.equal(denied(less, 'net.fetch'), null);
  assert.deepEqual(
    granted(
      revoke(
        app,
        granted(app).map((p) => p.key),
      ),
    ),
    [],
  );
});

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

const guest = async (code: string) => {
  const sent: any[] = [];
  const window: any = {};
  window.ReactNativeWebView = {
    postMessage: (s: string) => {
      const m = JSON.parse(s);
      if (!m.id) return;
      sent.push(parseUi(m.value));
      queueMicrotask(() => window.__reply(m.id, true, null));
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, setInterval: () => 0 });
  const tick = () => new Promise((r) => setTimeout(r, 10));
  await tick();
  return {
    last: () => sent.at(-1),
    fire: async (id: string, value?: unknown) => {
      window.__ui(id, value);
      await tick();
    },
  };
};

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

test('highlighting keeps every character and colors by language', () => {
  // biome-ignore lint/suspicious/noTemplateCurlyInString: the highlighted source contains a template placeholder on purpose
  const code = 'const a: number = `x${1 + 2}y`; // note\n';
  const spans = highlight(code, 'main.ts');
  assert.equal(spans.map((s) => s.text).join(''), code);
  for (const kind of ['keyword', 'string', 'number', 'comment'])
    assert.ok(
      spans.some((s) => s.kind === kind),
      kind,
    );
  for (const path of ['a.js', 'a.json', 'a.html', 'a.css']) {
    const text = '<p class="a">{"b": 1} /* c */</p>';
    assert.equal(
      highlight(text, path)
        .map((s) => s.text)
        .join(''),
      text,
    );
  }
  assert.deepEqual(highlight('const', 'a.txt'), [{ text: 'const' }]);
  assert.equal(highlight(' '.repeat(HIGHLIGHT_MAX + 1), 'a.js').length, 1);
});

test('Return keeps and adds indent, buttons shift lines', () => {
  assert.equal(autoIndent('if (a) {', 'if (a) {\n', 8)!.text, 'if (a) {\n  ');
  assert.equal(autoIndent('  x\n\ny', '  x\n\n\ny', 3)!.text, '  x\n  \n\ny');
  assert.equal(autoIndent('  x', '  x\n', 4)!.sel.start, 6); // cursor already reported as moved
  assert.equal(autoIndent('a', 'ab', 1), null);
  assert.deepEqual(shift('a\nb', { start: 0, end: 3 }, 1), { text: '  a\n  b', sel: { start: 2, end: 7 } });
  assert.equal(shift('  a\n  b', { start: 0, end: 4 }, -1).text, 'a\n  b');
  assert.deepEqual(shift('a', { start: 0, end: 0 }, -1), { text: 'a', sel: { start: 0, end: 0 } });
});

test('Shortcuts sees only enabled scripts, and a copy starts without access', () => {
  const app = (id: string, patch: object) => ({ id, name: id, code: '', storage: false, ...patch });
  const apps = [app('on', { kind: 'script', shortcuts: true }), app('off', { kind: 'script' }), app('page', { shortcuts: true }), app('gone', { kind: 'script', shortcuts: true, disabled: true })];
  assert.deepEqual(shortcutScripts(apps), [{ id: 'on', name: 'on' }]);
  assert.equal(copyApp(apps, 'on', 'next').at(-1)!.shortcuts, false);
});

test('undo groups quick typing and redo restores', () => {
  let h = newHistory();
  h = record(h, '', 'a', 1000);
  h = record(h, 'a', 'ab', 1100);
  h = record(h, 'ab', 'ab ', 1200);
  h = record(h, 'ab ', 'ab c', 5000);
  let text = 'ab c';
  [h, text] = undo(h, text);
  assert.equal(text, 'ab ');
  [h, text] = undo(h, text);
  assert.equal(text, 'ab');
  [h, text] = undo(h, text);
  assert.equal(text, '');
  [h, text] = undo(h, text);
  assert.equal(text, '');
  [h, text] = redo(h, text);
  assert.equal(text, 'ab');
  assert.equal(record(h, text, 'z', 9000).future.length, 0);
});

test('undo keeps typing apart from a deletion, paste or move just before it', () => {
  // Delete, then type at once: one undo removes only the typing.
  let h = record(newHistory(), 'ab;', 'ab', 1000);
  h = record(h, 'ab', 'abx', 1100);
  h = record(h, 'abx', 'abxy', 1200);
  assert.equal(undo(h, 'abxy')[1], 'ab');
  h = record(newHistory(), '', 'pasted', 1000);
  h = record(h, 'pasted', 'pasted!', 1100);
  assert.equal(undo(h, 'pasted!')[1], 'pasted');
  h = record(newHistory(), 'one two', 'onex two', 1000);
  h = record(h, 'onex two', 'onex twoy', 1100);
  assert.equal(undo(h, 'onex twoy')[1], 'onex two');
});

test('outdent moves a selection end only by what was removed before it', () => {
  assert.deepEqual(shift('  abc\n  x', { start: 0, end: 7 }, -1), { text: 'abc\nx', sel: { start: 0, end: 4 } });
  assert.deepEqual(shift('  abc\n  x', { start: 0, end: 9 }, -1), { text: 'abc\nx', sel: { start: 0, end: 5 } });
});

test('search is literal, replace keeps the rest, marks keep the text', () => {
  const code = 'A.a a*a a.A';
  assert.equal(findAll(code, 'a.a').length, 2);
  assert.equal(findAll(code, '').length, 0);
  assert.equal(replaceRanges(code, findAll(code, 'a.a'), '$&'), '$& a*a $&');
  const marked = mark(highlight('const cat = 1;', 'a.js'), findAll('const cat = 1;', 'st ca'), 0);
  assert.equal(marked.map((s) => s.text).join(''), 'const cat = 1;');
  assert.equal(
    marked
      .filter((s) => s.mark === 'current')
      .map((s) => s.text)
      .join(''),
    'st ca',
  );
  assert.deepEqual(place('ab\ncd', 4), { line: 1, column: 1 });
  assert.equal(widest('a\n\tb'), 5);
});

test('the file tree nests folders, rename and copy stay inside the rules', () => {
  assert.deepEqual(
    fileTree(['b.js', 'a/c/d.js', 'a/e.js']).map((e) => `${e.depth}:${e.path}`),
    ['0:a/', '1:a/c/', '2:a/c/d.js', '1:a/e.js', '0:b.js'],
  );
  const files = { 'a.js': '1', 'b.js': '2' };
  assert.deepEqual(Object.keys(renameFile(files, 'a.js', 'lib/a.js')), ['lib/a.js', 'b.js']);
  assert.throws(() => renameFile(files, 'a.js', 'b.js'), /exists/);
  assert.throws(() => renameFile(files, 'a.js', '../a.js'), /not allowed/);
  assert.throws(() => renameFile(files, 'a.js', 'main.js'), /reserved/);
  assert.throws(() => renameFile(files, 'a.js', 'a.wasm'), /wasm/);
  const once = copyFile(files, 'a.js');
  assert.equal(once.path, 'a copy.js');
  assert.equal(copyFile(once.files, 'a.js').path, 'a copy 2.js');
});

test('console filters, error places and line ranges', () => {
  const logs = [
    { level: 'log', text: 'Hi' },
    { level: 'warn', text: 'slow' },
    { level: 'error', text: 'Boom hi' },
  ] as const;
  assert.equal(filterLogs([...logs], 'warn', '').length, 2);
  assert.equal(filterLogs([...logs], 'error', '').length, 1);
  assert.equal(filterLogs([...logs], 'all', 'HI').length, 2);
  assert.deepEqual(compilePlace('lib/a.ts: Unexpected token (3:5)'), { file: 'lib/a.ts', line: 3 });
  assert.deepEqual(compilePlace('main.ts: bad (1:1)'), { file: undefined, line: 1 });
  assert.equal(compilePlace('nothing'), undefined);
  assert.deepEqual(lineRange('ab\ncde\n', 2), { start: 3, end: 6 });
  assert.deepEqual(lineRange('ab', 99), { start: 0, end: 2 });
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

test('folders copy whole, and editor preferences fall back safely', () => {
  const files = { 'a/x.js': '1', 'a/b/y.js': '2', 'ab.js': '3' };
  const once = copyFolder(files, 'a/');
  assert.deepEqual(
    Object.keys(once).filter((p) => p.startsWith('a copy/')),
    ['a copy/x.js', 'a copy/b/y.js'],
  );
  assert.ok(Object.hasOwn(copyFolder(once, 'a/'), 'a copy 2/x.js'));
  assert.equal(Object.keys(once).length, 5);
  assert.deepEqual(editorPrefs({ size: 'huge' as never, lineNumbers: false }), { size: 'medium', indent: '  ', lineNumbers: false, autoIndent: true });
  assert.equal(shift('a', { start: 0, end: 0 }, 1, '\t').text, '\ta');
  assert.equal(shift('      a', { start: 0, end: 0 }, -1, '    ').text, '  a');
  assert.equal(autoIndent('{', '{\n', 1, '    ')!.text, '{\n    ');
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

test('packages declare a version and a host API that this build has', () => {
  assert.deepEqual(packageMeta({ version: '1.2.3', sdk: 1 }), { version: '1.2.3', sdk: 1 });
  assert.throws(() => packageMeta({ sdk: 99 }), /Needs host API 99/);
  assert.throws(() => packageMeta({ version: 'v1' }), /1\.0\.0/);
  const zip = zipApp({ name: 'n', code: '1', version: '2.0.0', sdk: 1 });
  assert.equal(parseZip(zip).version, '2.0.0');
  assert.throws(() => parseZip(zipApp({ name: 'n', code: '1', sdk: 2 })), /Needs host API 2/);
});

test('checksums catch changed, extra and missing files', () => {
  const zip = zipApp({ name: 'n', code: 'return 1', files: { 'a.js': 'exports.a = 1' } });
  assert.equal(readPackage(zip).verified, true);
  const open = unzipSync(zip);
  const rezip = (change: Record<string, Uint8Array | undefined>) => {
    const next: Record<string, Uint8Array> = { ...open };
    for (const [p, b] of Object.entries(change)) {
      if (b) next[p] = b;
      else delete next[p];
    }
    return zipSync(next);
  };
  assert.throws(() => readPackage(rezip({ 'a.js': strToU8('exports.a = 2') })), /a\.js changed/);
  assert.throws(() => readPackage(rezip({ 'b.js': strToU8('1') })), /unlisted file b\.js/);
  assert.throws(() => readPackage(rezip({ 'a.js': undefined })), /a\.js is missing/);
  const bare = rezip({ 'manifest.json': strToU8('{"manifest":1,"name":"n","entry":"main.js"}') });
  assert.equal(readPackage(bare).verified, false);
});

test('install validates scripts and JSON before anything is added', () => {
  validateSources('main.ts', "import {\\n  a,\\n} from './a';\nconst n: number = await a();\nreturn n;", { 'd.json': '{}' });
  assert.throws(() => validateSources('main.js', 'const x = ('), /main\.js has an error/);
  assert.throws(() => validateSources('main.js', '1', { 'd.json': '{' }), /d\.json/);
  assert.equal(inspect('a.js', strToU8('const x = (')).summary, undefined);
});

test('a package updates its own app, keeps data and permissions, and rolls back', () => {
  const v1 = inspect('a.json', strToU8('{"manifest":1,"id":"p","name":"P","version":"1.0.0","code":"1"}'));
  const v2 = inspect('a.json', strToU8('{"manifest":1,"id":"p","name":"P","version":"2.0.0","code":"2"}'));
  const app = { ...v1.pack, id: 'i', name: 'Mine', storage: true, hosts: ['a.com'], tags: ['t'] };
  assert.equal(findInstalled([app], v2.pack), app);
  assert.equal(findInstalled([app], { packageId: 'other' }), undefined);
  assert.equal(findInstalled([app], {}), undefined);
  assert.equal(findInstalled(copyApp([app], 'i', 'c').slice(1), v2.pack), undefined);
  const next = updateApp(app, v2.pack);
  assert.deepEqual([next.id, next.name, next.storage, next.tags, next.version], ['i', 'Mine', true, ['t'], '2.0.0']);
  const back = rollback(next);
  assert.deepEqual([back.version, back.code, back.previous!.version], ['1.0.0', app.code, '2.0.0']);
  assert.throws(() => rollback(app), /No earlier version/);
  assert.match(updateSummary(next, v1.pack, v1.summary!), /2\.0\.0 → 1\.0\.0 \(older\)[\s\S]*Keeps data/);
});

test('exports carry the package id, and bad ids are refused', () => {
  assert.equal(parseZip(zipApp({ name: 'n', code: '1', packageId: 'abc-1' })).packageId, 'abc-1');
  assert.throws(() => packageMeta({ id: '../x' }), /manifest "id"/);
});

/** Runs mini-app code with working storage; returns the drawn tree and a way to press things. */
const withStore = async (code: string, store = new Map<string, unknown>(), files: Record<string, string> = {}) => {
  const sent: any[] = [],
    errors: string[] = [],
    logs: string[] = [];
  const window: any = {};
  window.ReactNativeWebView = {
    postMessage: (raw: string) => {
      const m = JSON.parse(raw);
      if (m.method === 'error') errors.push(m.text);
      if (m.method === 'log') logs.push(m.text);
      if (!m.id) return;
      let out: unknown = null;
      if (m.method === 'storage.get') out = store.get(m.key) ?? null;
      if (m.method === 'storage.set') store.set(m.key, m.value);
      if (m.method === 'ui.render') sent.push(parseUi(m.value));
      queueMicrotask(() => window.__reply(m.id, true, out));
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code, files))![1]!, { window, setInterval: () => 0, atob, WebAssembly });
  const tick = () => new Promise((r) => setTimeout(r, 15));
  await tick();
  const find = (node: any, match: (n: any) => boolean): any => (match(node) ? node : (node.children ?? []).map((c: any) => find(c, match)).find(Boolean));
  return {
    errors,
    logs,
    store,
    node: (match: (n: any) => boolean) => find(sent.at(-1), match),
    fire: async (id: string, value?: unknown) => {
      window.__ui(id, value);
      await tick();
    },
  };
};
const example = (slug: string) => readFileSync(new URL(`../examples/${slug}.json`, import.meta.url), 'utf8');
const template = (slug: string) => parseImport(`${slug}.json`, example(slug)).code;

test('every example package installs and draws a valid screen', async () => {
  for (const slug of ['counter', 'to-do-list', 'notes', 'converter']) {
    assert.ok(inspect(`${slug}.json`, strToU8(example(slug))).summary, slug);
    const g = await withStore(template(slug));
    assert.deepEqual(g.errors, [], slug);
    assert.ok(
      g.node(() => true),
      slug,
    );
  }
});

test('the to-do, notes and converter templates work', async () => {
  const g = await withStore(template('to-do-list'));
  await g.fire(g.node((n) => n.type === 'input').onChange, 'Milk');
  await g.fire(g.node((n) => n.title === 'Add').onPress);
  await g.fire(g.node((n) => n.type === 'toggle').onChange, true);
  assert.deepEqual(g.store.get('todos'), [{ title: 'Milk', done: true, id: 1 }]);
  await g.fire(g.node((n) => n.type === 'menu').items[0].onPress);
  assert.deepEqual(g.store.get('todos'), []);
  const n = await withStore(template('notes'));
  await n.fire(n.node((x) => x.title === 'New note').onPress);
  await n.fire(n.node((x) => x.type === 'input').onChange, 'Hi\nthere');
  await n.fire(n.node((x) => x.type === 'navigation').onBack);
  assert.ok(n.node((x) => x.title === 'Hi'));
  const c = await withStore(template('converter'));
  assert.ok(c.node((x) => x.value === '6.21'));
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

test('control labels keep their width inside a row', () => {
  assert.deepEqual(CONTROL_LABEL, { flexGrow: 1, flexShrink: 1 }); // no flexBasis 0
});

test('a template makes a clean copy under the same name', () => {
  const apps = [{ id: 't', name: 'Base', code: '1', storage: true, template: true, pinned: true, packageId: 'p' }];
  const made = fromTemplate(apps, 't', 'n')[1]!;
  assert.deepEqual([made.id, made.name, made.code, made.storage, made.pinned, made.template, made.packageId], ['n', 'Base', '1', false, false, undefined, undefined]);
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

test('npm packages are fetched once each and linked by URL', async () => {
  const pages: Record<string, string> = { [urlFor('x')]: "export * from '/x.mjs';", [`${CDN}/x.mjs`]: 'export const a = 1;' };
  const out = await collect("require('x'); require('x'); require('sdk/ui')", {}, async (u) => pages[u]!);
  assert.deepEqual([Object.keys(out.mods).length, Object.keys(out.alias)], [2, ['x']]);
});

test('host.launcher changes the workspace and icons, refusing bad values', () => {
  const lib = { apps: [{ id: 'a', name: 'A', code: '', storage: false }] };
  const set = launcherCall(lib, 'launcher.set', '', { color: 'pink', background: 'teal' }).lib;
  assert.equal((launcherCall(set, 'launcher.get', '', null).result as any).workspace.background, 'teal');
  assert.equal(launcherCall(lib, 'launcher.app', 'A', { icon: '🎨' }).lib.apps[0]!.icon, '🎨');
  assert.throws(() => launcherCall(lib, 'launcher.set', '', { color: 'nope' }), /color/);
});

test('redirects are followed, and lose credentials across hosts', async () => {
  const seen: any[] = [];
  const go = (to: string) =>
    netFetch(
      'https://a.com/',
      { method: 'POST', body: 'x', headers: { Authorization: 's' } },
      async (url, init) => {
        seen.push([url, init.method, init.body, init.headers.Authorization]);
        return url === 'https://a.com/' ? ({ ...reply(url), status: 302, headers: new Map([['v', to]]).set('location', to) } as any) : reply(url);
      },
      new AbortController(),
    );
  await go('https://b.com/');
  assert.deepEqual(seen[1], ['https://b.com/', 'GET', undefined, undefined]);
});

test('a streamed response stops at the limit', async () => {
  let reads = 0,
    stopped = false;
  const body = {
    getReader: () => ({
      read: async () => ({ done: ++reads > 400, value: new Uint8Array(100_000) }),
      cancel: async () => {
        stopped = true;
      },
    }),
  };
  await assert.rejects(
    netFetch('https://a.com/', {}, async (url) => ({ ...reply(url), body }) as any, new AbortController()),
    /too large/,
  );
  assert.deepEqual([reads, stopped], [301, true]);
});

test('export refuses what import would, and the root manifest wins', () => {
  assert.throws(() => zipApp({ name: 'n', code: '1', files: { 'a.js': '€'.repeat(UNPACKED_MAX / 3) } }), /too large/);
  assert.throws(() => zipApp({ name: 'n', code: 'x'.repeat(UNPACKED_MAX + 1) }), /too large to export/);
  assert.equal(parseZip(zipApp({ name: 'n', code: '1', files: { 'd/manifest.json': '{}' } })).name, 'n');
});

test('a capped read refuses before loading, and after when the size is unknown', async () => {
  let reads = 0;
  const file = (size: number | null) => ({
    size,
    bytes: async () => {
      reads++;
      return new Uint8Array(5);
    },
  });
  await assert.rejects(readCapped(file(9), 4, 'big'), /big/);
  assert.equal(reads, 0);
  await assert.rejects(readCapped(file(null), 4, 'big'), /big/);
  assert.equal((await readCapped(file(null), 5, 'big')).length, 5);
});

test('saves patch the stored app, wasm names are valid, members do not overwrite', () => {
  const stored = [{ id: 'a', name: 'n', code: '1', storage: false, launcher: false }];
  assert.deepEqual(patchApp(stored, 'a', { code: '2' }), [{ ...stored[0], code: '2' }]);
  assert.equal(wasmName('add.wasm', ''), 'add_wasm');
  assert.equal(wasmName('2024.wasm', ''), 'wasm_2024_wasm');
  assert.equal(wasmName('a-b.wasm', 'const a_b_wasm = 1;'), 'a_b_wasm_2');
  assert.deepEqual(setMember(setMember([], 'a', true), 'b', true), ['a', 'b']);
});

test('module syntax is found after code on one line, not in ordinary text', () => {
  for (const yes of ['export default 1', 'function f() {} export { f };', 'const a = 1; import x from "y";']) assert.equal(MODULE.test(yes), true, yes);
  for (const no of ['const exported = 1;', 'say("a; import this");', 'a(); importer();']) assert.equal(MODULE.test(no), false, no);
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

test('jsx errors keep their place, and member-named packages are fetched', async () => {
  assert.deepEqual(compilePlace('ui/a.tsx: bad (2:1)'), { file: 'ui/a.tsx', line: 2 });
  assert.deepEqual(compilePlace('main.js: bad (2:1)'), { file: undefined, line: 2 });
  const { alias } = await collect("require('constructor')", {}, async () => '');
  assert.equal(Object.hasOwn(alias, 'constructor'), true);
});

test('a package that throws while loading is not left in the cache', async () => {
  const sent: any[] = [];
  const window: any = { ReactNativeWebView: { postMessage: (s: string) => sent.push(JSON.parse(s)) } };
  const code = "let n = 0; for (let i = 0; i < 2; i++) { try { require('p'); } catch { n++; } } return n;";
  const html = guestHtml(code, {}, { alias: { p: 'u' }, mods: { u: "exports.a = 1; throw new Error('no');" } });
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(html)![1]!, { window, setInterval: () => 0 });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(sent.at(-1).result, '2');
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

test('reviewed installs keep identity, data grants and release notes', () => {
  const old = { id: 'a', packageId: 'p', name: 'Mine', code: 'return 1;', storage: true, version: '1.0.0' };
  const pack = { name: 'Theirs', code: 'return 2;', packageId: 'p', version: '2.0.0', changelog: 'Two' };
  const up = installInto([old], pack, 'update', 'n');
  assert.equal(up.id, 'a');
  assert.equal(up.apps.length, 1);
  assert.deepEqual([up.apps[0]!.name, up.apps[0]!.storage, up.apps[0]!.changelog], ['Mine', true, 'Two']);
  const back = rollback(up.apps[0]!);
  assert.deepEqual([back.code, back.changelog, back.previous!.changelog], ['return 1;', undefined, 'Two']);
  const copy = installInto([old], pack, 'new', 'n').apps[1]!;
  assert.deepEqual([copy.id, copy.name, copy.packageId, copy.storage], ['n', 'Theirs copy', undefined, false]);
  assert.throws(() => installInto([], pack, 'update', 'n'), /no longer installed/);
  assert.equal(versionChange('1.9.0', '1.10.0'), 'upgrade');
  assert.equal(versionChange('2.0.0', '1.0.0'), 'downgrade');
  assert.equal(versionChange('1.0.0', '1.0.0'), 'reinstall');
  assert.equal(versionChange(undefined, '1.0.0'), 'unversioned');
});

test('release notes are optional, bounded and survive export', () => {
  assert.equal(packageMeta({ changelog: 5 }).changelog, undefined);
  assert.equal(packageMeta({ changelog: 'x'.repeat(3000) }).changelog!.length, 2000);
  assert.equal(readPackage(zipApp({ name: 'N', code: 'return 1;', changelog: 'Fixed' })).pack.changelog, 'Fixed');
});

test('SDK reference search', () => {
  assert.equal(filterReference(''), REFERENCE);
  assert.ok(filterReference('fetch').length > 0);
  assert.ok(filterReference('FETCH').every((e) => e.calls.length > 0));
  assert.deepEqual(filterReference('zzzz-nothing'), []);
});

test('hints skip a bare open step and stop at the pass page', () => {
  assert.equal(startIndex(['Tap Open editor.', 'Type.']), 1);
  assert.equal(startIndex(['Tap Open editor, then Code.', 'Type.']), 0);
});

test('host completions follow the reference', () => {
  const labels = (code: string) => complete(code, code.length).map((c) => c.label);
  assert.ok(labels('host.').includes('storage'));
  assert.deepEqual(labels('await host.storage.g'), ['get']);
  assert.deepEqual(labels('ghost.'), []);
});

test('HTML mini-apps share the native dark palette', () => {
  const html = guestHtml('');
  for (const key of ['bg', 'text', 'accent', 'danger'] as const) assert.ok(html.includes(dark[key].toLowerCase()), key);
});

test('example packages install as verified packages', () => {
  for (const { file } of EXAMPLES) assert.ok(inspect(file, exampleZip(file)).summary, file);
});

test('the example kit adds through WASM and survives refused permissions', async () => {
  const out = compile(KIT.code, KIT.files, true);
  const g = await withStore(out.code, new Map(), out.files);
  await g.fire(g.node((n) => n.title === 'Add one').onPress);
  assert.deepEqual(g.errors, []);
  assert.ok(g.node((n) => n.value === '1'));
});

test('declared needs are granted only when allowed', () => {
  const { pack, summary } = inspect('example-kit.zip', exampleZip('example-kit.zip'));
  assert.doesNotMatch(summary!, /permission|bypass|Not verified/i);
  const { apps } = installInto([], pack, 'new', 'x');
  assert.deepEqual([apps[0]!.storage, apps[0]!.hosts], [false, []]);
  const yes = installInto([], pack, 'new', 'y', permissionReview(undefined, pack).asked).apps[0]!;
  assert.deepEqual([yes.storage, yes.hosts], [true, ['httpbin.org']]);
});

test('an update and a rollback remove what a release stops asking for', () => {
  const one = { name: 'P', packageId: 'p', code: '1', needs: ['storage', 'net:a.com'] };
  const old = { ...installInto([], one, 'new', 'x', one.needs).apps[0]!, clipboard: true };
  const two = { ...one, code: '2', needs: ['net:b.com'] };
  assert.deepEqual(permissionReview(old, two), { asked: ['net:b.com', 'clipboard'], allowed: ['clipboard'], removed: ['storage', 'net:a.com'], added: ['net:b.com'] });
  const up = updateApp(old, two);
  assert.deepEqual([up.storage, up.hosts, up.clipboard], [false, [], true]);
  const allowed = installInto([old], two, 'update', 'n', ['net:b.com']).apps[0]!;
  assert.deepEqual([allowed.hosts, allowed.clipboard], [['b.com'], false]);
  assert.deepEqual(rollback(allowed).hosts, []);
  // A package without a list takes back what the old one asked for.
  assert.equal(updateApp(old, { code: '3', packageId: 'p' }).storage, false);
  assert.deepEqual(parseZip(zipApp({ name: 'Mine', code: '', storage: true, hosts: ['a.com'] })).needs, ['storage', 'net:a.com']);
});

test('undo history is bounded by size and keeps the newest step', () => {
  let h = newHistory();
  const big = 'x'.repeat(900_000);
  for (let i = 0; i < 5; i++) h = record(h, `${big}${i}`, `${big}${i + 1}`, i * 1000);
  assert.equal(h.past.length, 2);
  assert.equal(h.past.at(-1), `${big}4`);
});

test('the SDK document lists every reference call', () => {
  const doc = readFileSync(new URL('../docs/SDK.md', import.meta.url), 'utf8');
  const missing = REFERENCE.flatMap((g) => g.calls.map(([c]) => c)).filter((c) => !doc.includes(c.split('(')[0]!));
  assert.deepEqual(missing, []);
});

test('the lockdown script removes network APIs and hides frame windows', () => {
  class Frame {
    get contentWindow() {
      return {};
    }
  }
  const window: Record<string, any> = { HTMLIFrameElement: Frame, ReactNativeWebView: {} };
  window.self = window;
  window.top = {};
  vm.runInNewContext(LOCKDOWN, { window });
  assert.deepEqual([new Frame().contentWindow, window.ReactNativeWebView], [null, undefined]);
  assert.ok(guestHtml('').includes(LOCKDOWN));
});

test('a dragged point maps to a slot inside the list', () => {
  assert.equal(slotAt(150, 120, 100, 104, 4, 6), 5);
  assert.equal(slotAt(-20, -20, 100, 104, 4, 6), 0);
  assert.equal(slotAt(999, 999, 100, 104, 4, 6), 5);
});

test('every test app parses, and the date control is validated', () => {
  for (const { app, apps } of CHECKS) for (const a of [...(app ? [app] : []), ...(apps ?? [])]) if (a.id !== 'test-05514-syntax') validateSources('main.js', a.code, a.files);
  const root = (value: unknown) => ({ version: 1, root: { type: 'datetime', title: 'At', value, onChange: 'h1' } });
  assert.equal(parseUi(root(0)).type, 'datetime');
  assert.throws(() => parseUi(root('now')), /value must be/);
});

test('require() in comments and strings downloads nothing', async () => {
  const code = `// require('a')\n/* require('b') */\nconst s = "require('c')", t = \`require('d')\`, u = 'http://x'; require('real')`;
  const out = await collect(code, {}, async () => '');
  assert.deepEqual(Object.keys(out.alias), ['real']);
});

test('updates open What\u2019s New, which links to tests only for vital checks', () => {
  assert.ok(readFileSync('app/index.tsx', 'utf8').includes("router.push('/whatsnew')"));
  assert.match(readFileSync('app/whatsnew.tsx', 'utf8'), /CHECKS\.some\(\(c\) => c\.vital\)/);
  assert.doesNotMatch(readFileSync('app/testing.tsx', 'utf8'), /NEWS/);
});

test('rejected host calls carry a code', () => {
  assert.throws(() => fsApply({}, 'fs.read', '../x'), { code: 'invalid' });
  assert.throws(() => fsApply({}, 'fs.write', 'a', 'x'.repeat(2_000_000)), { code: 'limit' });
  assert.ok(guestHtml('').includes("code: code || 'failed'"));
});

test('storage and secrets can be listed and removed', async () => {
  assert.deepEqual(storageApply({ b: 1, a: 2 }, 'storage.keys', '').result, ['a', 'b']);
  assert.equal(storageApply({}, 'storage.remove', 'a').result, false);
  const vault = vaultOf();
  await secretCall(vault, 'x', 'secrets.set', 'k', 'v');
  assert.deepEqual(await secretCall(vault, 'x', 'secrets.list', ''), ['k']);
  assert.equal(await secretCall(vault, 'x', 'secrets.remove', 'k'), true);
  assert.equal(await secretCall(vault, 'x', 'secrets.remove', 'k'), false);
});

test('requests report timeout settings and network failures by code', async () => {
  const fail = async () => {
    throw new TypeError('Network request failed');
  };
  await assert.rejects(netFetch('https://a.com/', {}, fail, new AbortController()), { code: 'network' });
  await assert.rejects(netFetch('https://a.com/', { timeout: 5 }, fail, new AbortController()), { code: 'invalid' });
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

test('permission requests respect the manifest', () => {
  requestable({}, 'clipboard');
  requestable({ needs: ['net:a.com'] }, 'net:a.com');
  assert.throws(() => requestable({}, 'camera'), { code: 'invalid' });
  assert.throws(() => requestable({ needs: ['storage'] }, 'secrets'), { code: 'permission' });
});

test('requires refuses newer capabilities; old packages still import', () => {
  assert.deepEqual(packageMeta({ requires: { ui: 4 } }).requires, { ui: 4 });
  assert.throws(() => packageMeta({ requires: { ui: 99 } }), /Update ADHDMaxx/);
  assert.throws(() => packageMeta({ requires: { camera: 1 } }), /has none/);
  for (const file of readdirSync('examples').filter((f) => f.endsWith('.json'))) assert.ok(parseImport(file, readFileSync(`examples/${file}`, 'utf8')).code);
  assert.deepEqual(parseImport('old.json', '{"manifest":1,"name":"Old","code":"return 1"}'), { name: 'Old', code: 'return 1' });
});

test('the manifest schema, permissions and SDK docs agree with the code', () => {
  const schema = JSON.parse(readFileSync('sdk/manifest.schema.json', 'utf8'));
  const need = new RegExp(schema.properties.needs.items.pattern);
  assert.deepEqual(
    packageMeta({ needs: ['storage', 'net:a.com', 'camera'] }).needs,
    ['storage', 'net:a.com', 'camera'].filter((n) => need.test(n)),
  );
  const docs = readFileSync('docs/SDK.md', 'utf8');
  for (const name of Object.keys(CAPABILITIES)) assert.match(docs, new RegExp(`\\b${name === 'net' ? 'fetch' : name === 'events' ? 'on' : name}\\b`));
});

test('script type survives import, export and update; apps are unchanged', () => {
  const json = (type?: string) => JSON.stringify({ manifest: 1, name: 'S', id: 's', code: 'return 1', type });
  const pack = parseImport('s.json', json('script'));
  assert.equal(pack.kind, 'script');
  assert.equal(parseImport('s.json', json('app')).kind, undefined);
  assert.throws(() => parseImport('s.json', json('daemon')), /type/);
  const installed = { ...pack, id: 'i', storage: false };
  const next = updateApp(installed, parseImport('s.json', json()));
  assert.equal(next.kind, undefined);
  assert.equal(rollback(next).kind, 'script');
  assert.equal(readPackage(zipApp(installed)).pack.kind, 'script');
  assert.equal(unsupported({}, 'ui.render'), null);
  assert.ok(unsupported({ kind: 'script' }, 'events.on'));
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

test('errors carry a code and a trace through packaged files', async () => {
  const files = { 'a.js': "exports.go = () =>\n  require('./b')();", 'b.js': "module.exports = () => {\n\n  throw Object.assign(new Error('boom'), { code: 'invalid' });\n};" };
  const sent = await runGuest("require('./a').go()", files);
  const e = parseEvent(JSON.stringify(sent)) as Extract<ReturnType<typeof parseEvent>, { method: 'error' }>;
  assert.deepEqual(e!.trace, ['b.js:3', 'a.js:2']);
  assert.equal(errorText({ ...e!, file: 'b.js', line: 3 }), 'b.js:3: boom [invalid]\n  at a.js:2');
});

/** Every public call, from the guest side. A method added without a caller here fails the next test. */
const EVERY_CALL = `const c = new AbortController();
const jobs = [host.job.get(), host.job.save({}), host.job.done(1), host.job.clear(), host.transfer.start('https://a.com'), host.share({ file: 'a' }), host.transfer.upload('https://a.com', 'a'), host.transfer.resume('i'), host.activity.show({ title: 't' }), host.activity.end(), host.transfer.list(), host.transfer.read('i'), host.transfer.remove('i'), host.storage.get('k'), host.storage.set('k', 1), host.storage.remove('k'), host.storage.keys(),
  host.fs.read('a'), host.fs.write('a', 'b'), host.fs.list(), host.fs.remove('a'), host.fs.append('a', 'b'), host.fs.size('a'),
  host.secrets.get('n'), host.secrets.set('n', 'v'), host.secrets.remove('n'), host.secrets.list(),
  host.fetch('https://a.com', { signal: c.signal }), host.stream('https://a.com').then(s => Promise.all([s.read(), s.cancel()])), host.socket('wss://a.com').then(s => s.send('t')), host.run.call('s', { signal: c.signal }),
  host.clipboard.read(), host.clipboard.write('t'), host.share('t'), host.device(), host.haptics('light'),
  host.photos.pick(), host.photos.take(), host.notify.schedule('n', {}), host.notify.cancel('n'), host.notify.list(), host.location(),
  host.folders.readChunk('i', 'a'), host.folders.writeChunk('i', 'a', ''), host.folders.hash('i', 'a'), host.folders.watch('i'), host.folders.changes('w'), host.folders.unwatch('w'), host.folders.pick(), host.folders.list(), host.folders.remove('i'), host.folders.entries('i'), host.folders.read('i', 'a'), host.folders.write('i', 'a', 't'), host.folders.pickFile(), host.folders.stat('i'), host.folders.mkdir('i', 'a'), host.folders.move('i', 'a', 'b'), host.folders.delete('i', 'a'), host.folders.zip('i', 'a', 'b'), host.folders.unzip('i', 'a', 'b'), host.folders.job('j'), host.folders.cancel('j'),
  host.crypto.hash(''), host.crypto.hmac('', ''), host.crypto.encrypt('', ''), host.crypto.decrypt('', ''), host.crypto.random(), host.crypto.derive('p', ''), host.crypto.job('j'), host.crypto.cancel('j'),
  host.kv.get('k'), host.kv.set('k', 1), host.kv.remove('k'), host.kv.keys(), host.sql.query('SELECT 1'), host.sql.batch([]), host.sql.migrate([]),
  host.bluetooth.state(), host.bluetooth.scan(), host.bluetooth.connect('i'), host.bluetooth.read('i', '180F', '2A19'), host.bluetooth.write('i', '180F', '2A19', ''), host.bluetooth.subscribe('i', '180F', '2A19'), host.bluetooth.changes('i', '180F', '2A19'), host.bluetooth.disconnect('i'),
  host.network.status(), host.network.discover('_http._tcp'), host.mcp.tools({}), host.mcp.call({}), host.git.repos({}), host.git.clone({}), host.git.status({}), host.git.pull({}), host.git.commit({}), host.git.push({}), host.git.checkout({}), host.git.log({}), host.git.list({}), host.git.read({}), host.git.write({}), host.git.remove({}), host.git.delete({}), host.ssh.exec({}), host.ssh.list({}), host.ssh.read({}), host.ssh.write({}), host.ssh.mkdir({}), host.ssh.rename({}), host.ssh.remove({}),
  host.launcher.get(), host.launcher.set({}), host.launcher.app('a', {}),
  host.on('appstate', () => {}).then(off => off()),
  host.ui.render({ type: 'divider' }), host.ui.alert('m'), host.ui.confirm('m'), host.ui.choose('t', ['a']), host.ui.prompt('t'), host.ui.announce('a'),
  host.permissions.list(), host.permissions.request('storage'), host.run.progress(1), host.run.open('a'), host.run.save(1)];
c.abort();
await Promise.all(jobs);`;

test('every capability method is reachable from the guest and gated by its permission', async () => {
  const sent = new Set<string>();
  const window: any = {
    ReactNativeWebView: {
      postMessage: (s: string) => {
        const m = parseEvent(s);
        if (!m || !('id' in m)) return;
        sent.add(m.method);
        setTimeout(() => window.__reply(m.id, true, null), 0);
      },
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(EVERY_CALL))![1]!, { window, AbortController, setInterval: () => 0, setTimeout });
  await new Promise((r) => setTimeout(r, 250));
  const methods = Object.values(CAPABILITIES).flatMap((c) => [...c.methods] as string[]);
  assert.deepEqual(
    methods.filter((m) => !sent.has(m)),
    [],
  );
  const none = { storage: false };
  const all = { storage: true, secrets: true, hosts: ['a.com'], clipboard: true, photos: true, notify: true, location: true, folders: true, bluetooth: true, lan: true, launcher: true, scripts: true };
  for (const c of Object.values(CAPABILITIES))
    for (const m of c.methods) {
      if (c.permission) assert.ok(denied(none, m), m);
      assert.equal(denied(all, m), null, m);
    }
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

const LANGUAGES = {
  id: 'test-05517-languages',
  name: 'Test 0.55.17 languages',
  kind: 'script',
  storage: false,
  ts: true,
  code: "import { two } from './lib';\nimport data from './data.json';\nconst wasm: any = await host.wasm('add.wasm');\nreturn wasm.add(two, data.n);",
  files: { 'lib/index.ts': 'export const two: number = 2;', 'data.json': '{"n":8}', 'add.wasm': 'AGFzbQEAAAABBwFgAn9/AX8DAgEABwcBA2FkZAAACgkBBwAgACABags=' },
};

test('language fixtures run together: TS, folder index, JSON, WASM and TSX', async () => {
  const built = compile(LANGUAGES.code, LANGUAGES.files, LANGUAGES.ts);
  assert.deepEqual(await runGuest(built.code, built.files), { method: 'done', result: '10' });
  const tsx = compile("const view = require('./v').default; return view();", { 'v.tsx': 'export default (): unknown => <text value="hi" />;' });
  const stub = { alias: { 'react/jsx-runtime': 'jsx' }, mods: { jsx: 'exports.jsx = (type, props) => ({ type, ...props });' } };
  const out: any[] = [];
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(tsx.code, tsx.files, stub))![1]!, {
    window: { ReactNativeWebView: { postMessage: (s: string) => out.push(JSON.parse(s)) } },
    setInterval: () => 0,
  });
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(JSON.parse(out.at(-1).result), { type: 'text', value: 'hi' });
});

test('the capability matrix lists every capability at its current version', () => {
  const doc = readFileSync('docs/SDK.md', 'utf8');
  for (const [name, c] of Object.entries(CAPABILITIES)) assert.match(doc, new RegExp(`\\| ${name} \\| ${c.version} \\| (implemented|partial|experimental) \\|`), name);
});

test('reference examples cover every area and keep their manifest', () => {
  const source = EXAMPLES.map(({ pack }) => `${pack.code} ${Object.values('files' in pack ? pack.files : {}).join(' ')}`).join(' ');
  for (const api of ['host.ui.', '<h1>', 'react-dom/client', 'host.fetch', 'host.storage.', 'host.fs.', 'host.secrets.', 'host.on(', './lib/card']) assert.ok(source.includes(api), api);
  assert.equal(new Set(EXAMPLES.map((e) => e.pack.packageId)).size, EXAMPLES.length);
  assert.equal(inspect('v.zip', exampleZip('example-vault.zip')).pack.kind, 'script');
});

test('the vault example runs against the real file and secret rules', async () => {
  let files: Record<string, string> = {};
  const vault = vaultOf();
  const window: any = {};
  let result: unknown;
  window.ReactNativeWebView = {
    postMessage: async (raw: string) => {
      const m = JSON.parse(raw);
      if (m.method === 'done') result = m.result;
      if (!m.id) return;
      let out: unknown;
      if (m.method.startsWith('fs.')) {
        const r = fsApply(files, m.method, m.key, m.value);
        files = r.next ?? files;
        out = r.result;
      } else out = await secretCall(vault, 'v', m.method, m.key, m.value);
      window.__reply(m.id, true, out);
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(VAULT.code))![1]!, { window, setInterval: () => 0 });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(result, 'hello, files 1, secrets token');
});

test('the React example compiles and asks only for pinned React packages', async () => {
  const built = compile(REACT.code, REACT.files, true);
  const asked: string[] = [];
  await collect(built.code, built.files, async (url) => {
    asked.push(url);
    return 'export default 1;';
  });
  assert.deepEqual(asked.map((u) => u.split('?')[0]).sort(), ['react-dom@19.2.0/client', 'react@19.2.0', 'react@19.2.0/jsx-runtime'].map((p) => `${CDN}/${p}`).sort());
});

test('a package lifecycle keeps identity and data, and never widens grants', () => {
  const v1 = { name: 'L', packageId: 'life', version: '1.0.0', code: '1', needs: ['storage'] };
  const v2 = { ...v1, version: '2.0.0', code: '2', needs: ['storage', 'secrets'] };
  const first = installInto([], parseZip(zipApp(v1)), 'new', 'id1', ['storage']).apps;
  const named = [{ ...first[0]!, name: 'Renamed', folder: 'Mine' }];
  const updated = installInto(named, parseZip(zipApp(v2)), 'update', 'unused');
  const app = updated.apps[0]!;
  assert.deepEqual([updated.id, app.name, app.folder, app.version, app.storage, app.secrets], ['id1', 'Renamed', 'Mine', '2.0.0', true, false]);
  const back = rollback(app);
  assert.deepEqual([back.id, back.code, back.packageId, back.storage, back.secrets], ['id1', '1', 'life', true, false]);
  assert.equal(rollback(back).code, '2');
  const copy = installInto(updated.apps, v2, 'new', 'id2').apps[1]!;
  assert.deepEqual([copy.name, copy.packageId, copy.storage], ['L copy', undefined, false]);
  assert.equal(findInstalled([copy], v2), undefined);
  assert.throws(() => installInto([], v2, 'update', 'x'), /no longer installed/);
});

test('an edited, added or missing file fails integrity', () => {
  const raw = unzipSync(zipApp({ name: 'I', code: '1', files: { 'a.js': '2' } }));
  const { 'a.js': _, ...missing } = raw;
  for (const [files, why] of [
    [{ ...raw, 'a.js': strToU8('3') }, /a\.js changed/],
    [{ ...raw, 'b.js': strToU8('3') }, /unlisted file b\.js/],
    [missing, /a\.js is missing/],
  ] as const)
    assert.throws(() => inspect('i.zip', zipSync(files)), why);
});

test('uninstall forgets the app only after every cleanup worked', async () => {
  const done: string[] = [];
  const ok = (name: string) => async () => done.push(name);
  const bad = () => Promise.reject(new Error('keychain locked'));
  await assert.rejects(uninstall([bad, ok('data')], ok('forget')), /keychain locked/);
  assert.deepEqual(done, ['data']);
  await uninstall([ok('secrets')], ok('forget'));
  assert.deepEqual(done, ['data', 'secrets', 'forget']);
});

const coded = (c: string) => (e: unknown) => (e as { code?: string }).code === c;

test('quotas refuse the write, keep the old data and allow the next one', async () => {
  const kept = { a: 'x' };
  assert.throws(() => fsApply(kept, 'fs.write', 'b', 'x'.repeat(1_100_000)), coded('limit'));
  assert.throws(() => storageApply(kept, 'storage.set', 'b', 'x'.repeat(1_100_000)), coded('limit'));
  assert.deepEqual(kept, { a: 'x' });
  assert.equal(fsApply(kept, 'fs.write', 'b', 'y').next?.b, 'y');
  const vault = vaultOf();
  for (let i = 0; i < 20; i++) await secretCall(vault, 'a', 'secrets.set', `n${i}`, 'v');
  await assert.rejects(secretCall(vault, 'a', 'secrets.set', 'more', 'v'), coded('limit'));
  await secretCall(vault, 'a', 'secrets.set', 'n0', 'w');
  assert.equal(await secretCall(vault, 'b', 'secrets.get', 'n0'), null);
});

test('a failed or cleared event source can be opened again', async () => {
  let starts = 0,
    stops = 0;
  const source = () => {
    if (++starts === 1) throw new Error('unavailable');
    return () => void stops++;
  };
  const events = createEvents({ appstate: source, theme: source, location: source, notification: source }, () => {});
  await assert.rejects(events.on('theme'), /unavailable/);
  await events.on('theme');
  events.clear();
  events.clear();
  await events.on('theme');
  assert.deepEqual([starts, stops], [3, 1]);
});

test('a hung request times out and the next one works', async () => {
  const abort = new AbortController();
  const hang = () => new Promise<never>((_, no) => abort.signal.addEventListener('abort', () => no(new Error('aborted'))));
  await assert.rejects(netFetch('https://a.com', { timeout: 1000 }, hang, abort), coded('timeout'));
  assert.equal((await netFetch('https://a.com', {}, async () => reply('https://a.com'), new AbortController())).status, 200);
});

test('runs share no globals and cannot replace the host', async () => {
  await runGuest('globalThis.leak = 1');
  assert.equal((await runGuest('return typeof globalThis.leak')).result, 'undefined');
  assert.equal((await runGuest('try { host.fs.read = 1 } catch {} return typeof host.fs.read')).result, 'function');
});

test('device results group by area, toggle and export', () => {
  // Fixtures: a release with nothing to test ships no checks.
  const CHECKS: Check[] = ['A', 'B'].map((title) => ({ area: title, title, steps: [], pass: 'p' }));
  assert.deepEqual(
    byArea(CHECKS).flatMap((g) => g.checks.map((c) => c.number)),
    CHECKS.map((_, i) => i + 1),
  );
  const title = CHECKS[0]!.title;
  const marks = toggleMark({}, title, 'fail');
  assert.deepEqual(toggleMark(marks, title, 'fail'), {});
  const text = report('1.0.0', 'ios 26', CHECKS, marks);
  assert.match(text, new RegExp(`1\\. FAIL: ${title}`));
  assert.match(report('1.0.0', 'ios 26', CHECKS, {}), /not run/);
});

// S47: frozen shapes from earlier releases. Never edit these to make a change pass.
test('S47: packages from earlier releases still install', () => {
  const bytes = (v: unknown) => strToU8(JSON.stringify(v));
  // No version, id, type, needs or checksums.
  const json = inspect('old.json', bytes({ manifest: 1, name: 'Old', code: 'return 1' }));
  assert.deepEqual([json.pack.name, json.pack.code, json.pack.version], ['Old', 'return 1', undefined]);
  const zip = inspect('old.zip', zipSync({ 'old/manifest.json': bytes({ manifest: 1, name: 'Old', sdk: 1, requires: { storage: 1, ui: 1 } }), 'old/main.js': strToU8('return 2') }));
  assert.equal(zip.pack.code, 'return 2');
  assert.match(zip.summary!, /No version/);
  assert.throws(() => inspect('new.json', bytes({ manifest: 1, name: 'New', code: '1', sdk: 2 })), /Needs host API 2/);
});

test('S47: apps and libraries saved by earlier releases still load', () => {
  // A release kept before 0.54.0 has no needs list, so a rollback takes no grants.
  const old = { id: 'a', name: 'A', code: '2', storage: true, previous: { code: '1' } };
  assert.deepEqual([rollback(old).code, rollback(old).storage], ['1', true]);
  const library = { apps: [old], grid: true };
  assert.deepEqual(repair(library), library);
});

test('S47: no public method or capability version goes away', () => {
  const frozen: Record<string, [number, string]> = {
    storage: [2, 'get set remove keys'],
    fs: [1, 'read write list remove'],
    secrets: [2, 'get set remove list'],
    net: [2, 'fetch abort'],
    clipboard: [1, 'read write'],
    share: [1, 'text'],
    device: [1, 'info'],
    haptics: [1, 'play'],
    photos: [1, 'pick take'],
    notify: [1, 'schedule cancel list'],
    location: [1, 'get'],
    launcher: [1, 'get set app'],
    events: [1, 'on off'],
    ui: [4, 'render alert confirm choose prompt announce'],
    permissions: [1, 'list request'],
    wasm: [2, ''],
    run: [2, 'progress open call abort save'],
  };
  for (const [name, [version, methods]] of Object.entries(frozen)) {
    const now = CAPABILITIES[name as keyof typeof CAPABILITIES];
    assert.ok(now.version >= version, name);
    for (const m of methods.split(' ').filter(Boolean)) assert.ok((now.methods as readonly string[]).includes(`${name}.${m}`), `${name}.${m}`);
  }
});

test('a page paints its own background, so its text never depends on what is behind it', () => {
  assert.match(guestHtml(''), /html\{background:var\(--host-bg\)/);
});

test('the report carries the last ten timings', () => {
  let list: Timing[] = [];
  for (let i = 0; i < 12; i++) list = keepTiming(list, { name: 'T', build: i, total: i + 1 });
  assert.deepEqual([list.length, list[0]!.build], [10, 2]);
  assert.match(report('1', 'd', CHECKS, {}, list), /Timings\nT: build 2 ms, total 3 ms/);
  assert.doesNotMatch(report('1', 'd', CHECKS, {}), /^Timings$/m);
});

test('a blocked host shows as a stall, and timings say when the heap is unknown', () => {
  let at = 0;
  const watch = watchStall(50, () => at);
  at = 450;
  assert.equal(watch.worst(), 400);
  watch.stop();
  assert.match(report('1', 'd', CHECKS, {}, [{ name: 'T', build: 1, total: 2, stall: 3, heap: 4_500_000 }]), /longest stall 3 ms, host JS heap 4\.5 MB/);
  assert.match(report('1', 'd', CHECKS, {}, [{ name: 'T', build: 1, total: 2 }]), /heap not reported/);
});

test('a workspace export keeps a typed icon', () => {
  const text = exportWorkspace({ id: 'x', name: 'X', icon: '🚀' }, []);
  assert.equal(importWorkspace({ apps: [] as any[] }, text, 'y').lib.workspaces!.at(-1)!.icon, '🚀');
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

test('the IPA workflow is manual, unsigned and least-privileged', () => {
  const yml = readFileSync('.github/workflows/build-ios.yml', 'utf8');
  assert.match(yml, /on:\n {2}workflow_dispatch:\npermissions:\n {2}contents: read\n/);
  assert.match(yml, /CODE_SIGNING_ALLOWED=NO/);
  assert.deepEqual([...new Set(yml.match(/secrets\.\w+/g))], ['secrets.BARK_DEVICE_KEY']);
});

test('folders: per-app grants, safe paths, stale bookmarks and missing native module', async () => {
  const code = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
  const saved: Record<string, Grant[]> = {};
  const store = {
    load: async (a: string) => saved[a] ?? [],
    change: async (a: string, fn: (g: Grant[]) => Grant[]) => {
      saved[a] = fn(saved[a] ?? []);
    },
  };
  const ran: string[] = [];
  const bridge: FolderBridge = {
    watch: async () => 'w',
    changes: async () => ({ changed: false, version: '' }),
    unwatch: async () => {},
    pick: async () => ({ bookmark: 'old', name: 'Docs' }),
    pickFile: async () => ({ bookmark: 'f', name: 'a.txt' }),
    start: async () => 'job',
    job: async () => ({ state: 'done' }),
    cancel: async () => {},
    run: async (bookmark, op, path) => {
      ran.push(`${bookmark} ${op} ${path}`);
      if (path === 'gone') throw Object.assign(new Error('lost'), { code: 'permission' });
      return { value: 'hi', bookmark: bookmark === 'old' ? 'new' : undefined };
    },
  };
  const call = (app: string, method: string, id = '', value?: unknown) => folderCall(bridge, store, app, method, id, value);
  const { id } = (await call('a', 'folders.pick')) as { id: string };
  assert.deepEqual(await call('a', 'folders.list'), [{ id, name: 'Docs' }]);
  await assert.rejects(call('b', 'folders.read', id, 'x'), code('permission'));
  for (const path of ['../x', '/x', 'a//b', '']) await assert.rejects(call('a', 'folders.read', id, path), code('invalid'), path);
  assert.deepEqual(ran, []);
  assert.equal(await call('a', 'folders.read', id, 'x'), 'hi');
  await call('a', 'folders.entries', id);
  assert.deepEqual(ran, ['old read x', 'new entries ']);
  await assert.rejects(call('a', 'folders.read', id, 'gone'), code('permission'));
  assert.equal(await call('a', 'folders.remove', id), true);
  await assert.rejects(folderCall(null, store, 'a', 'folders.list', ''), code('unsupported'));
  unavailable.add('folders');
  assert.doesNotMatch(guestHtml(''), /"folders":3/);
  unavailable.delete('folders');
  assert.match(guestHtml(''), /"folders":3/);
});

function fakeFolders() {
  const saved: Record<string, Grant[]> = {};
  const log: unknown[][] = [];
  let next = 0;
  const bridge: FolderBridge = {
    pick: async () => ({ bookmark: 'd', name: 'Docs' }),
    pickFile: async () => ({ bookmark: 'f', name: 'a.txt' }),
    run: async (...args) => {
      log.push(args);
      if (args[4].ifVersion === 'old') throw Object.assign(new Error('changed'), { code: 'conflict' });
      return { value: 'v2' };
    },
    start: async (...args) => {
      log.push(args);
      return `job${++next}`;
    },
    job: async () => ({ state: 'running' }),
    cancel: async (id) => {
      log.push(['cancel', id]);
    },
    watch: async () => `watch${++next}`,
    changes: async () => ({ changed: true, version: 'v' }),
    unwatch: async (id) => {
      log.push(['unwatch', id]);
    },
  };
  const store = {
    load: async (a: string) => saved[a] ?? [],
    change: async (a: string, fn: (g: Grant[]) => Grant[]) => {
      saved[a] = fn(saved[a] ?? []);
    },
  };
  const call = (app: string, method: string, id = '', value?: unknown) => folderCall(bridge, store, app, method, id, value);
  return { bridge, log, call };
}
const hostCode = (c: string) => (e: unknown) => (e as { code?: string }).code === c;

test('folders: file grants, edits and conflicts', async () => {
  const { call, log } = fakeFolders();
  const file = (await call('a', 'folders.pickFile')) as { id: string };
  const dir = (await call('a', 'folders.pick')) as { id: string };
  assert.equal(await call('a', 'folders.write', file.id, { path: '', text: 't' }), 'v2');
  await assert.rejects(call('a', 'folders.read', file.id, 'x'), hostCode('invalid'));
  await assert.rejects(call('a', 'folders.delete', file.id, { path: '' }), hostCode('invalid'));
  await assert.rejects(call('a', 'folders.write', dir.id, { path: 'x', text: 't', ifVersion: 'old' }), hostCode('conflict'));
  await assert.rejects(call('a', 'folders.move', dir.id, { path: 'x', to: '../y' }), hostCode('invalid'));
  await assert.rejects(call('a', 'folders.delete', dir.id, { path: '' }), hostCode('invalid'));
  log.length = 0;
  await call('a', 'folders.delete', dir.id, { path: 'x', recursive: true });
  assert.deepEqual(log, [['d', 'delete', 'x', null, { recursive: '1' }]]);
});

test('folders: jobs belong to their mini-app, are capped and released', async () => {
  const { bridge, call, log } = fakeFolders();
  const { id } = (await call('j', 'folders.pick')) as { id: string };
  const zip = () => call('j', 'folders.zip', id, { path: '', to: 'a.zip' });
  const first = (await zip()) as string;
  await assert.rejects(call('other', 'folders.job', first), hostCode('invalid'));
  await assert.rejects(call('other', 'folders.cancel', first), hostCode('invalid'));
  await assert.rejects(call('j', 'folders.unzip', id, { path: 'a.zip', to: '../out' }), hostCode('invalid'));
  await zip();
  await zip();
  await zip();
  await assert.rejects(zip(), hostCode('limit'));
  log.length = 0;
  releaseFolders(bridge, 'j');
  assert.equal(log.length, MAX_ACTIVE_JOBS);
  await assert.rejects(call('j', 'folders.job', first), hostCode('invalid'));
});

test('folders: chunks are bounded; hashes and watches belong to their mini-app', async () => {
  const { bridge, call, log } = fakeFolders();
  const { id } = (await call('w', 'folders.pickFile')) as { id: string };
  await call('w', 'folders.readChunk', id, { path: '' });
  assert.deepEqual(log.at(-1)?.[4], { offset: '0', length: '65536' });
  for (const value of [
    { path: '', length: 262145 },
    { path: '', offset: -1 },
  ])
    await assert.rejects(call('w', 'folders.readChunk', id, value), hostCode('invalid'));
  await assert.rejects(call('w', 'folders.writeChunk', id, { path: '', data: 'no!' }), hostCode('invalid'));
  await call('w', 'folders.writeChunk', id, { path: '', data: 'aGk=', offset: 2 });
  await call('w', 'folders.hash', id, '');
  assert.equal(log.at(-1)?.[1], 'hash');
  const watch = (await call('w', 'folders.watch', id, '')) as string;
  await assert.rejects(call('x', 'folders.changes', watch), hostCode('invalid'));
  assert.deepEqual(await call('w', 'folders.changes', watch), { changed: true, version: 'v' });
  releaseFolders(bridge, 'w');
  assert.deepEqual(log.at(-1), ['unwatch', watch]);
  await assert.rejects(call('w', 'folders.changes', watch), hostCode('invalid'));
});

test('SQL stays inside its own database', () => {
  const code = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
  for (const sql of ["ATTACH 'x.db' AS x", '/* a */ detach x', "VACUUM INTO 'y'", 'PRAGMA max_page_count = 9', 'SELECT load_extension(1)']) assert.throws(() => checkSql(sql), code('permission'), sql);
  assert.throws(() => checkSql('COMMIT'), code('invalid'));
  assert.throws(() => checkSql('SELECT 1; SELECT 2'), code('invalid'));
  assert.equal(checkSql("SELECT 'attach; pragma' AS note;"), "SELECT 'attach; pragma' AS note;");
});

test('migrations run only the new steps and refuse a newer database', async () => {
  let version = 1;
  const ran: string[] = [];
  const db: Db = {
    run: async (sql) => {
      ran.push(sql);
      const set = /^PRAGMA user_version = (\d+)$/.exec(sql);
      if (set) version = Number(set[1]);
      return { rows: sql === 'PRAGMA user_version' ? [{ user_version: version }] : [], changes: 0, lastId: 0 };
    },
    transaction: (work) => work(),
  };
  const bridge = { open: async () => db, remove: async () => {} };
  assert.equal(await dbCall(bridge, 'm', 'sql.migrate', '', ['CREATE TABLE a (n)', 'CREATE TABLE b (n)']), 2);
  assert.ok(!ran.includes('CREATE TABLE a (n)') && ran.includes('CREATE TABLE b (n)'));
  await assert.rejects(dbCall(bridge, 'm', 'sql.migrate', '', ['CREATE TABLE a (n)']), { code: 'conflict' });
});

test('crypto jobs belong to their mini-app and end with it', async () => {
  const cancelled: string[] = [];
  let next = 0;
  const bridge = { crypto: async () => '', derive: async () => `job${++next}`, job: async () => ({ state: 'running' }), cancel: async (id: string) => void cancelled.push(id) };
  const args = { password: 'p', salt: '' };
  const job = (await cryptoCall(bridge, 'c', 'crypto.derive', '', args)) as string;
  await assert.rejects(cryptoCall(bridge, 'other', 'crypto.job', job), { code: 'invalid' });
  for (let i = 0; i < 3; i++) await cryptoCall(bridge, 'c', 'crypto.derive', '', args);
  await assert.rejects(cryptoCall(bridge, 'c', 'crypto.derive', '', args), { code: 'limit' });
  releaseCrypto(bridge, 'c');
  assert.equal(cancelled.length, 4);
});

test('a failed migration names its step and database version', async () => {
  const db: Db = {
    run: async (sql) => {
      if (sql.startsWith('CREATE TABLE t')) throw new Error('table t already exists');
      return { rows: [], changes: 0, lastId: 0 };
    },
    transaction: (work) => work(),
  };
  const bridge = { open: async () => db, remove: async () => {} };
  await assert.rejects(dbCall(bridge, 'm', 'sql.migrate', '', ['CREATE TABLE t (n)']), /step 1 failed on a version 0 database/);
});

test('hint bubbles pick the longest named target and never cover it', () => {
  assert.equal(targetFor('Tap Run again.', ['Run', 'Run again']), 'Run again');
  assert.equal(targetFor('Running now.', ['Run']), undefined);
  const screen = { width: 400, height: 800 };
  assert.equal(placeBubble({ x: 300, y: 50, width: 44, height: 44 }, screen).top, 102);
  assert.equal(placeBubble({ x: 0, y: 700, width: 44, height: 44 }, screen).bottom, 108);
});

test('a statement without columns is never iterated, so it runs once', async () => {
  const statement = (columns: string[]) => ({ executeAsync: async () => (async function* () {})(), getColumnNamesAsync: async () => columns });
  assert.equal((await firstRun(statement([]), [])).rows, null);
  assert.ok((await firstRun(statement(['n']), [])).rows);
});

test('recorded runs mark device checks and appear in the report', () => {
  const run = (output: string, session = 'a') => ({ status: 'ok' as const, output, session });
  // Fixtures, not this release's checks, which are replaced every patch.
  const base = { area: 'A', steps: [], pass: 'p' };
  const sql: Check = { ...base, title: 'Twice', judge: (runs) => (runs.length > 1 ? 'pass' : undefined) };
  const restart: Check = { ...base, title: 'Restart', judge: (runs) => (runs.some((r) => r.session !== runs.at(-1)!.session) ? 'pass' : undefined) };
  assert.deepEqual(judged([sql], { [sql.title]: [run('✅')] }), {});
  assert.deepEqual(judged([sql], { [sql.title]: [run('✅'), run('✅')] }), { [sql.title]: 'pass' });
  assert.deepEqual(judged([sql], { [sql.title]: [{ ...run('boom'), status: 'error' }] }), { [sql.title]: 'fail' });
  assert.deepEqual(judged([restart], { [restart.title]: [run('(picked now) ✅'), run('(remembered) ✅', 'b')] }), { [restart.title]: 'pass' });
  assert.match(report('1', 'd', [sql], {}, [], { [sql.title]: [run('a\nb')] }), /run 1 ok: a \| b/);
});

test('only an exact run link is accepted', () => {
  assert.deepEqual(parseLink(runLink('abc-1')), { id: 'abc-1', input: null });
  assert.deepEqual(parseLink('adhdmaxx://run/abc?input=a%20b%26c'), { id: 'abc', input: 'a b&c' });
  for (const bad of [
    'adhdmaxx://permissions',
    'adhdmaxx://edit/abc',
    'adhdmaxx://run/abc?shortcut=1',
    'adhdmaxx://run/abc?input=1&check=x',
    'adhdmaxx://run/abc#x',
    'adhdmaxx://run/a/b',
    'adhdmaxx://run/abc?input=%E0%A4%A',
    `adhdmaxx://run/abc?input=${'a'.repeat(LINK_INPUT_MAX + 1)}`,
    'https://run/abc',
    'exp://10.0.0.1:8081/--/run/abc',
    null,
  ])
    assert.equal(parseLink(bad), null, String(bad));
});

test('a link runs only an app with Allow links on, and a copy starts without it', () => {
  const app = (id: string, patch: object) => ({ id, name: id, code: '', storage: false, ...patch });
  const apps = [app('on', { links: true }), app('off', {}), app('gone', { links: true, disabled: true })];
  assert.equal(linkTarget(apps, 'on')?.id, 'on');
  assert.equal(linkTarget(apps, 'off'), undefined);
  assert.equal(linkTarget(apps, 'gone'), undefined);
  assert.equal(copyApp(apps, 'on', 'next').at(-1)!.links, false);
});

test('outside URLs never navigate by path; a valid link is set aside once', () => {
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://permissions', initial: true }), '/');
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://edit/abc', initial: false }), null);
  assert.equal(incoming.take(), null);
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://run/abc?input=hi', initial: false }), null);
  assert.deepEqual(incoming.take(), { id: 'abc', input: 'hi' });
  assert.equal(incoming.take(), null);
});

test('shared text is accepted from the share URL only, and set aside once', () => {
  assert.equal(parseShare('adhdmaxx://share?text=a%20b%26c%23+d'), 'a b&c#+d');
  for (const bad of [
    'adhdmaxx://share',
    'adhdmaxx://share?text=',
    'adhdmaxx://share?text=a&x=1',
    'adhdmaxx://share?text=%E0%A4%A',
    `adhdmaxx://share?text=${'a'.repeat(LINK_INPUT_MAX + 1)}`,
    'https://share?text=a',
    null,
  ])
    assert.equal(parseShare(bad), null, String(bad));
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://share?text=hi', initial: false }), null);
  assert.deepEqual(incoming.take(), { shared: 'hi' });
});

test('the share extension is built with extension-only APIs', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync('plugins/withShareExtension.js', 'utf8'), /APPLICATION_EXTENSION_API_ONLY: 'YES'/);
});

test('packages far past the old limits import, and the new ones still hold', () => {
  const files = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`d/${i}.json`, '1']));
  assert.equal(Object.keys(parseZip(zipApp({ name: 'n', code: '1', files: files(FILE_COUNT_MAX) })).files).length, FILE_COUNT_MAX);
  assert.throws(() => zipApp({ name: 'n', code: '1', files: files(FILE_COUNT_MAX + 1) }), /Too many files/);
});

const memoryDb = async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const sql = new DatabaseSync(':memory:');
  return {
    async run(text: string, params: unknown[]) {
      const statement = sql.prepare(text);
      if (/^SELECT/.test(text)) return { rows: statement.all(...(params as string[])) as Record<string, unknown>[], changes: 0, lastId: 0 };
      return { rows: [], changes: Number(statement.run(...(params as string[])).changes), lastId: 0 };
    },
    async transaction(work: () => Promise<void>) {
      sql.exec('BEGIN');
      try {
        await work();
        sql.exec('COMMIT');
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
    },
  };
};

test('saved data moves to rows once and is not brought back', async () => {
  const db = await memoryDb();
  const old = async () => ({ a: { n: 1 }, 'nul\0key': 'x\0y' });
  await prepare(db, 'storage', old);
  assert.deepEqual(await dataCall(db, 'storage', 'storage.keys', ''), ['a', 'nul\0key']);
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'nul\0key'), 'x\0y');
  assert.equal(await dataCall(db, 'storage', 'storage.remove', 'a'), true);
  await prepare(db, 'storage', old);
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'a'), null);
  // The two spaces are apart.
  await prepare(db, 'fs', async () => ({ 'n.txt': 'old' }));
  assert.equal(await dataCall(db, 'fs', 'fs.read', 'n.txt'), 'old');
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'n.txt'), null);
  await assert.rejects(dataCall(db, 'fs', 'fs.write', '../x', 'y'), { code: 'invalid' });
});

test('a failed move keeps nothing, so it is tried again', async () => {
  const db = await memoryDb();
  const run = db.run;
  db.run = async (text, params) => {
    if (text.startsWith('INSERT INTO moved')) throw new Error('killed');
    return run(text, params);
  };
  await assert.rejects(
    prepare(db, 'storage', async () => ({ a: 1 })),
    /killed/,
  );
  db.run = run;
  await prepare(db, 'storage', async () => ({ a: 2 }));
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'a'), 2);
});

test('data calls may be large, other messages may not', async () => {
  const db = await memoryDb();
  await prepare(db, 'storage', async () => ({}));
  const big = 'x'.repeat(5_000_000);
  await dataCall(db, 'storage', 'storage.set', 'big', big);
  assert.equal(await dataCall(db, 'storage', 'storage.get', 'big'), big);
  const message = (method: string, length: number) => JSON.stringify({ id: 1, method, key: 'k', value: 'x'.repeat(length) });
  assert.ok(parseEvent(message('storage.set', 5_000_000)));
  assert.equal(parseEvent(message('notify.schedule', 200_000)), null);
  assert.equal(parseEvent(message('storage.set', CALL_MAX + 2000)), null);
});

test('a check that ships a test app has a button to open it', () => {
  for (const c of CHECKS) if (c.app) assert.ok(c.open, c.title);
});

test('the library keeps code apart and a light app cannot overwrite it', async () => {
  const data = new Map<string, string>([
    [
      'library',
      JSON.stringify({
        grid: true,
        apps: [
          { id: 'a', code: '1' },
          { id: 'b', code: '2', files: { f: 'x' }, previous: { code: '0', version: '1' } },
        ],
      }),
    ],
  ]);
  const written: string[] = [];
  const records = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => void (written.push(k), data.set(k, v)),
    multiGet: async (keys: string[]) => keys.map((k) => [k, data.get(k) ?? null] as const),
    multiSet: async (pairs: [string, string][]) => pairs.forEach(([k, v]) => (written.push(k), data.set(k, v))),
    multiRemove: async (keys: string[]) => keys.forEach((k) => data.delete(k)),
  };
  type A = { id: string; code: string; name?: string; files?: Record<string, string>; previous?: { code: string; version?: string }; light?: boolean };
  type L = { grid: boolean; apps: A[] };
  const initial: L = { grid: false, apps: [] };
  const store = shelf<L>(records);
  const moved = await store.read(initial);
  assert.deepEqual(written, ['src:a', 'src:b', 'app:a', 'app:b', 'library']);
  assert.deepEqual(moved.apps[1], { id: 'b', code: '', light: true, previous: { code: '', version: '1' } });
  const b = moved.apps[1]!;
  assert.deepEqual(await store.full(b), { id: 'b', code: '2', files: { f: 'x' }, previous: { code: '0', version: '1' } });

  // Renaming an unloaded app leaves its code alone; writing code to one is refused.
  written.length = 0;
  await store.save({ ...moved, apps: [moved.apps[0]!, { ...b, name: 'B' }] });
  assert.deepEqual(written, ['app:b', 'library']);
  const renamed = (await store.read(initial)).apps[1]!;
  await assert.rejects(store.save({ ...moved, apps: [{ ...renamed, code: 'new' }] }), /before its code was loaded/);
  await assert.rejects(store.save({ ...moved, apps: [{ ...renamed, id: 'copy' }] }), /before its code was loaded/);
  assert.equal((await shelf<L>(records).full(renamed)).code, '2');

  await store.save({ ...moved, apps: [renamed] });
  assert.equal(data.has('src:a'), false);

  // A 0.63.4 record with its code inside is split on first read.
  data.set('library', JSON.stringify({ grid: true, apps: ['old'] }));
  data.set('app:old', JSON.stringify({ id: 'old', code: '9' }));
  const again = shelf<L>(records);
  assert.equal((await again.full((await again.read(initial)).apps[0]!)).code, '9');
  assert.equal(JSON.parse(data.get('app:old')!).code, '');
  data.delete('app:old');
  await assert.rejects(shelf<L>(records).read(initial), /could not be read/);
});

test('saved files are browsed one folder level at a time', () => {
  const paths = ['a.txt', 'n/b.txt', 'n/deep/c.txt', 'nn/d.txt'];
  assert.deepEqual(level(paths, ''), {
    folders: [
      { name: 'n', path: 'n', count: 2 },
      { name: 'nn', path: 'nn', count: 1 },
    ],
    files: [{ name: 'a.txt', path: 'a.txt' }],
  });
  assert.deepEqual(level(paths, 'n'), { folders: [{ name: 'deep', path: 'n/deep', count: 1 }], files: [{ name: 'b.txt', path: 'n/b.txt' }] });
  assert.equal(quoteName('a"b'), '"a""b"');
  assert.equal(exportName('a/b c.json'), 'a_b_c.json');
  assert.equal(asText(undefined), 'null');
  const archive = unzipSync(zipFiles({ 'a.txt': 'hello', 'n/b.txt': 'world' }));
  assert.deepEqual(archive['a.txt'], strToU8('hello'));
  assert.deepEqual(archive['n/b.txt'], strToU8('world'));
  assert.deepEqual(expandFileSelection(['n'], ['a.txt', 'n/b.txt', 'n/deep/c.txt']), ['n/b.txt', 'n/deep/c.txt']);
  assert.deepEqual(expandFileSelection(['a.txt'], ['a.txt', 'n/b.txt']), ['a.txt']);
  assert.deepEqual(expandFileSelection(['a.txt', 'n'], ['a.txt', 'n/b.txt', 'n/deep/c.txt']), ['a.txt', 'n/b.txt', 'n/deep/c.txt']);
});

test('guests may start workers from packaged files only, and test apps show their console', () => {
  assert.match(guestHtml(''), /worker-src blob:;/);
  assert.match(guestHtml(''), /files, wasm, worker,/);
  for (const { app } of CHECKS) if (app && app.kind !== 'script') assert.ok(app.devMode, app.id);
});

test('appended files read in pieces and past the call limit', async () => {
  const db = await memoryDb();
  await prepare(db, 'fs', async () => ({ 'old.txt': 'abc' }));
  const fs = (method: string, path: string, value?: unknown) => dataCall(db, 'fs', method, path, value);
  await fs('fs.append', 'old.txt', 'def');
  assert.equal(await fs('fs.read', 'old.txt'), 'abcdef');
  assert.equal(await fs('fs.read', 'old.txt', { offset: 2, length: 3 }), 'cde');
  for (let i = 0; i < 3; i++) await fs('fs.append', 'big', 'x'.repeat(4_000_000) + i);
  assert.equal(await fs('fs.size', 'big'), 12_000_003);
  await assert.rejects(fs('fs.read', 'big'), { code: 'limit' });
  assert.equal(await fs('fs.read', 'big', { offset: 3_999_999, length: 4 }), 'x0xx');
  // A character split across two appends survives.
  await fs('fs.append', 'u', 'a\ud83d');
  await fs('fs.append', 'u', '\ude00');
  assert.equal(await fs('fs.read', 'u'), 'a\u{1f600}');
  await fs('fs.write', 'big', 'new');
  assert.equal(await fs('fs.read', 'big'), 'new');
  assert.equal(await fs('fs.remove', 'old.txt'), true);
  assert.equal(await fs('fs.size', 'old.txt'), null);
  await assert.rejects(fs('fs.read', 'u', { offset: -1 }), { code: 'invalid' });
  assert.equal(fsApply({ a: 'ab' }, 'fs.append', 'a', 'c').next?.a, 'abc');
});

test('a .glb is packaged as bytes, checked, and survives export', async () => {
  const header = '{"asset":{"version":"2.0"}}'.padEnd(40);
  const bytes = new Uint8Array(20 + header.length);
  new Uint32Array(bytes.buffer, 0, 5).set([0x46546c67, 2, bytes.length, header.length, 0x4e4f534a]);
  bytes.set(
    Uint8Array.from(header, (c) => c.charCodeAt(0)),
    20,
  );
  const text = Buffer.from(bytes).toString('base64');
  assert.deepEqual(readAsset('a.glb', bytes), { kind: 'file', path: 'a.glb', text });
  assert.equal(parseZip(zipApp({ name: 'n', code: '1', files: { 'a.glb': text } })).files['a.glb'], text);
  assert.throws(() => readAsset('a.glb', bytes.slice(0, -4)), /glTF/);
  const json = JSON.stringify({ images: [{ uri: 'skin.png' }] }).padEnd(40);
  const linked = new Uint8Array(20 + json.length);
  new Uint32Array(linked.buffer, 0, 5).set([0x46546c67, 2, linked.length, json.length, 0x4e4f534a]);
  linked.set(new TextEncoder().encode(json), 20);
  assert.throws(() => readAsset('a.glb', linked), /self-contained/);
  assert.throws(() => renameFile({ 'a.glb': text }, 'a.glb', 'a.wasm'), /keeps its type/);
  assert.equal((await runGuest("return host.files['a.glb'] instanceof Uint8Array", { 'a.glb': text })).result, 'true');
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

test('the report ends with the background lines', () => {
  assert.match(report('1', 'ios', [], {}, [], {}, 'Background: available'), /\n\nBackground: available$/);
});

test('host.share({ file }) needs storage and shares only the named file', async () => {
  assert.match(denied({ storage: false }, 'share.file') ?? '', /Storage/);
  assert.equal(denied({ storage: false }, 'share.text'), null);
  const seen: string[] = [];
  const native = { shareFile: async (name: string, text: string) => (seen.push(name, text), true) } as unknown as Native;
  assert.equal(await deviceCall(native, 'share.file', 'out/a.txt', 'hi'), true);
  assert.deepEqual(seen, ['a.txt', 'hi']);
  await assert.rejects(deviceCall(native, 'share.file', 'none', null), /No file/);
});

test('public error codes and skill limits match the runtime', () => {
  const codes = (path: string) => /type ErrorCode = ([^;]+);/.exec(readFileSync(path, 'utf8'))?.[1];
  assert.equal(codes('sdk/host.d.ts'), codes('src/errors.ts'));
  const guide = readFileSync('skills/adhdmaxx-sdk/references/manifest-and-packaging.md', 'utf8');
  assert.ok(guide.includes('ZIP package: 20 MB') && guide.includes('Unpacked package: 50 MB'));
});

test('the SDK distribution matches its sources', () => {
  for (const [name, text] of Object.entries(distribution())) assert.equal(readFileSync(`skills/adhdmaxx-sdk/${name}`, 'utf8'), text, `${name}: run npm run sdk`);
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

test('only files iOS put in the Inbox are opened', () => {
  assert.ok(parseOpened('file:///var/x/Documents/Inbox/a%20b.txt'));
  for (const bad of ['file:///var/x/Documents/a.txt', 'file:///var/x/Documents/Inbox/../a', 'file:///var/x/Documents/Inbox/%2e%2e', 'https://a.com/Documents/Inbox/a'])
    assert.equal(parseOpened(bad), null, bad);
});

test('the share extension sends a file’s text, not its path', () => {
  const swift = readFileSync('plugins/share/ShareViewController.swift', 'utf8');
  assert.ok(swift.indexOf('file.isFileURL') < swift.indexOf('(value as? URL)?.absoluteString'));
  assert.match(swift, /String\(contentsOf: file, encoding: \.utf8\)/);
});

test('bluetooth checks arguments before the native side sees them', async () => {
  const seen: unknown[][] = [];
  const bridge = new Proxy({} as BluetoothBridge, {
    get:
      (_, name) =>
      async (...args: unknown[]) =>
        void seen.push([name, ...args]),
  });
  const call = (method: string, value?: unknown) => bluetoothCall(bridge, 'a', method, 'd', value);
  await call('bluetooth.scan', { services: ['180F'], seconds: 2 });
  await call('bluetooth.write', { service: '180F', characteristic: '2A19', data: 'AQ==' });
  assert.deepEqual(seen, [
    ['scan', 'a', ['180F'], 2],
    ['write', 'a', 'd', '180F', '2A19', 'AQ==', true],
  ]);
  await assert.rejects(call('bluetooth.scan', { services: ['battery'] }), /UUID/);
  await assert.rejects(call('bluetooth.scan', { seconds: 31 }), /1 to 30/);
  await assert.rejects(call('bluetooth.read', { service: '180F' }), /characteristic/);
  await assert.rejects(call('bluetooth.write', { service: '180F', characteristic: '2A19', data: 'A'.repeat(688) }), /512/);
  assert.equal(seen.length, 2);
  await assert.rejects(bluetoothCall(null, 'a', 'bluetooth.state', ''), /0\.71\.0/);
  const off = { state: () => Promise.reject(Object.assign(new Error('off'), { code: 'permission' })) } as unknown as BluetoothBridge;
  await assert.rejects(bluetoothCall(off, 'a', 'bluetooth.state', ''), { code: 'permission' });
});

test('network discovery needs the grant and a declared type', async () => {
  const bridge: NetworkBridge = { status: async () => ({ online: true }), discover: async () => [] };
  assert.deepEqual(await networkCall(bridge, 'network.discover', '_http._tcp'), []);
  await assert.rejects(networkCall(bridge, 'network.discover', '_evil._tcp'), /one of/);
  await assert.rejects(networkCall(bridge, 'network.discover', '_http._tcp', { seconds: 60 }), /1 to 15/);
  const app = { storage: false };
  assert.equal(denied(app, 'network.status'), null);
  assert.match(denied(app, 'network.discover')!, /Local network/);
  assert.match(denied(app, 'bluetooth.scan')!, /Bluetooth/);
  const plist = JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.infoPlist;
  assert.deepEqual(plist.NSBonjourServices, [...SERVICE_TYPES]);
});

test('choose takes a full Bluetooth scan', async () => {
  const dialogs = createDialogs({ choose: async (_: string, list: string[]) => list.length - 1 } as unknown as Parameters<typeof createDialogs>[0]);
  const options = Array.from({ length: 100 }, (_, i) => `d${i}`);
  assert.equal(await dialogs('ui.choose', { title: 't', options }), 'd99');
  await assert.rejects(dialogs('ui.choose', { title: 't', options: [...options, 'x'] }), { code: 'invalid' });
});

test('N-D01: redirect modes and streamed bodies', async () => {
  const moved = async () => ({ status: 302, ok: false, url: 'https://a.com/', headers: { forEach: (f: (v: string, k: string) => void) => f('https://b.com/', 'location') }, text: async () => '' });
  assert.equal((await netFetch('https://a.com/', { redirect: 'manual' }, moved, new AbortController())).status, 302);
  await assert.rejects(netFetch('https://a.com/', { redirect: 'error' }, moved, new AbortController()), { code: 'network' });
  const parts = [new Uint8Array([104, 195]), new Uint8Array([169])];
  const chunked = async () => ({
    status: 200,
    ok: true,
    url: 'https://a.com/',
    headers: { forEach: () => {} },
    text: async () => '',
    body: { getReader: () => ({ read: async () => ({ done: !parts.length, value: parts.shift() }), cancel: async () => {} }) },
  });
  const { session } = await netStream('https://a.com/', {}, chunked, new AbortController());
  assert.equal((await session.read(undefined))!.join(''), 'h\u00e9');
  assert.equal(await session.read(undefined), null);
});

test('N-D01: sockets take ws and wss URLs, queue messages and close on abort', async () => {
  const made = () => {
    const socket: Socket = { onopen: null, onmessage: null, onerror: null, onclose: null, send: (t) => socket.onmessage?.({ data: t }), close: () => {} };
    setTimeout(() => socket.onopen?.());
    return socket;
  };
  assert.throws(() => netSocket('https://a.com', {}, made, new AbortController()), { code: 'invalid' });
  const abort = new AbortController();
  const session = await netSocket('wss://a.com', {}, made, abort);
  session.send!('one');
  session.send!('two');
  assert.deepEqual(await session.read(undefined), ['one', 'two']);
  await assert.rejects(session.read(1000), { code: 'timeout' });
  abort.abort();
  await assert.rejects(session.read(undefined), { code: 'cancelled' });
  assert.throws(() => session.send!('late'), { code: 'network' });
});

test('ssh remembers the server key only after success and reports a change', async () => {
  const stored = new Map<string, string>();
  const keys = { get: async (s: string) => stored.get(s) ?? null, set: async (s: string, k: string) => void stored.set(s, k) };
  const sent: any[] = [];
  let reply: object = { ok: false, error: 'auth', message: 'no', hostKey: 'SHA256:a' };
  const bridge = { run: async (r: string) => (sent.push(JSON.parse(r)), JSON.stringify(reply)) };
  const options = { host: 'Box', username: 'u', password: 'p', command: 'ls' };
  await assert.rejects(sshCall(bridge, keys, 'ssh.exec', options), { code: 'permission' });
  assert.equal(stored.size, 0);
  reply = { ok: true, stdout: 'x', stderr: '', code: 0, hostKey: 'SHA256:a' };
  await sshCall(bridge, keys, 'ssh.exec', options);
  assert.equal(stored.get('box:22'), 'SHA256:a');
  reply = { ok: false, error: 'hostKey', message: 'The server key changed' };
  await assert.rejects(sshCall(bridge, keys, 'ssh.exec', options), /acceptNewHostKey/);
  assert.equal(sent.at(-1).hostKey, 'SHA256:a');
  await assert.rejects(sshCall(bridge, keys, 'ssh.exec', { ...options, acceptNewHostKey: true }));
  assert.equal(sent.at(-1).hostKey, undefined);
  await assert.rejects(sshCall(null, keys, 'ssh.exec', options), { code: 'unsupported' });
});

test('sftp calls pass their options and report an old IPA', async () => {
  const keys = { get: async () => null, set: async () => {} };
  const sent: any[] = [];
  let reply: object = { ok: true, data: 'hi', entries: [], hostKey: 'SHA256:a' };
  const bridge = { run: async (r: string) => (sent.push(JSON.parse(r)), JSON.stringify(reply)) };
  const login = { host: 'h', username: 'u', password: 'p', path: 'f' };
  assert.equal(await sshCall(bridge, keys, 'ssh.read', login), 'hi');
  assert.equal(sent.at(-1).op, 'read');
  assert.deepEqual(await sshCall(bridge, keys, 'ssh.list', login), []);
  assert.equal(await sshCall(bridge, keys, 'ssh.write', { ...login, data: '' }), null);
  await assert.rejects(sshCall(bridge, keys, 'ssh.write', login), /data is required/);
  await assert.rejects(sshCall(bridge, keys, 'ssh.rename', login), /to is required/);
  reply = { ok: false, error: 'input', message: 'missing field `command` at line 1' };
  await assert.rejects(sshCall(bridge, keys, 'ssh.list', login), { code: 'unsupported' });
});

test('git calls check options and map native errors', async () => {
  const sent: any[] = [];
  let reply: object = { ok: true, result: { branch: 'main' } };
  const bridge = { git: async (r: string) => (sent.push(JSON.parse(r)), JSON.stringify(reply)) };
  assert.deepEqual(await gitCall(bridge, 'git.clone', { repo: 'r', url: 'https://x/r', timeout: 5000, base: '/' }), { branch: 'main' });
  assert.equal(sent[0].timeoutMs, 5000);
  assert.equal(sent[0].base, undefined);
  await assert.rejects(gitCall(bridge, 'git.commit', { repo: 'r', message: 'm' }), /name is required/);
  reply = { ok: false, error: 'auth', message: 'refused' };
  await assert.rejects(gitCall(bridge, 'git.push', { repo: 'r' }), { code: 'permission' });
  await assert.rejects(gitCall(null, 'git.repos', {}), { code: 'unsupported' });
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

test('mcp speaks the new protocol, falls back to sessions, and runs a tool once', async () => {
  for (const old of [false, true]) {
    const seen: string[] = [];
    const send = async (_url: string, init: any) => {
      if (init.method === 'DELETE') return new Response(null);
      const m = JSON.parse(init.body);
      if (old && m.params?._meta) return new Response('no session', { status: 400 });
      seen.push(m.method);
      if (m.id === undefined) return new Response(null, { status: 202 });
      const result = m.method === 'tools/list' ? { tools: [{ name: 't' }] } : m.method === 'tools/call' ? { content: [] } : { protocolVersion: '2025-06-18' };
      const body = JSON.stringify({ jsonrpc: '2.0', id: m.id, result });
      return new Response(`event: message\ndata: ${body}\n\n`, { headers: { 'content-type': 'text/event-stream', 'mcp-session-id': 's' } });
    };
    assert.deepEqual(await mcpCall(send, 'mcp.call', { url: 'https://x/mcp', name: 't' }, new AbortController()), { content: [] });
    assert.equal(seen.filter((n) => n === 'tools/call').length, 1);
    assert.equal(seen.includes('initialize'), old);
  }
  const refused = async () => new Response('', { status: 401 });
  await assert.rejects(mcpCall(refused, 'mcp.tools', { url: 'https://x' }, new AbortController()), { code: 'permission' });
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
