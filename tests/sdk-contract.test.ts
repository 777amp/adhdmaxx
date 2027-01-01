import { mb, ZIP_MAX, UNPACKED_MAX } from '../src/limits.ts';
import { distribution } from '../tools/sdk.mts';
import { CAPABILITIES, denied, guestHtml, parseEvent, packageMeta } from '../src/core.ts';
import { compile } from '../src/compile.ts';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { inspect, validateSources } from '../src/install.ts';
import { strToU8 } from 'fflate';
import { fsApply } from '../src/fs.ts';
import { filterReference, REFERENCE } from '../src/reference.ts';
import { parseUi } from '../src/ui-schema.ts';
import { CDN, collect } from '../src/npm.ts';
import { secretCall } from '../src/secrets.ts';
import { CHECKS } from '../src/testing.ts';
import { EXAMPLES, exampleZip, KIT, REACT, VAULT } from '../src/examples.ts';
import { complete } from '../src/complete.ts';
import { startIndex } from '../src/hint.ts';
import { runGuest, vaultOf, withStore, example, template } from './support/helpers.ts';

/** Every public call, from the guest side. A method added without a caller here fails the next test. */
const EVERY_CALL = `const c = new AbortController();
const jobs = [host.job.get(), host.job.save({}), host.job.done(1), host.job.clear(), host.transfer.start('https://a.com'), host.share({ file: 'a' }), host.transfer.upload('https://a.com', 'a'), host.transfer.resume('i'), host.activity.show({ title: 't' }), host.activity.end(), host.transfer.list(), host.transfer.read('i'), host.transfer.remove('i'), host.storage.get('k'), host.storage.set('k', 1), host.storage.remove('k'), host.storage.keys(),
  host.fs.read('a'), host.fs.write('a', 'b'), host.fs.list(), host.fs.remove('a'), host.fs.append('a', 'b'), host.fs.size('a'),
  host.secrets.get('n'), host.secrets.set('n', 'v'), host.secrets.remove('n'), host.secrets.list(),
  host.fetch('https://a.com', { signal: c.signal }), host.stream('https://a.com').then(s => Promise.all([s.read(), s.cancel()])), host.socket('wss://a.com').then(s => s.send('t')), host.run.call('s', { signal: c.signal }),
  host.clipboard.read(), host.clipboard.write('t'), host.share('t'), host.device(), host.haptics('light'),
  host.photos.pick(), host.photos.take(), host.notify.schedule('n', {}), host.notify.cancel('n'), host.notify.list(), host.location(),
  host.folders.readChunk('i', 'a'), host.folders.writeChunk('i', 'a', ''), host.folders.hash('i', 'a'), host.folders.watch('i'), host.folders.changes('w'), host.folders.unwatch('w'), host.folders.pick(), host.folders.list(), host.folders.remove('i'), host.folders.entries('i'), host.folders.read('i', 'a'), host.folders.write('i', 'a', 't'), host.folders.pickFile(), host.folders.stat('i'), host.folders.mkdir('i', 'a'), host.folders.move('i', 'a', 'b'), host.folders.delete('i', 'a'), host.folders.zip('i', 'a', 'b'), host.folders.unzip('i', 'a', 'b'), host.folders.job('j'), host.folders.cancel('j'),
  host.image.filters(), host.image.inspect('a.jpg'), host.image.process('a.jpg','b.png'),
  host.pdf.inspect('a'), host.pdf.text('a'), host.pdf.render('a',0,'page.png'), host.pdf.create(['x'],'a.pdf'), host.quickLook.show(['a']),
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
const LANGUAGES = {
  id: 'test-05517-languages',
  name: 'Test 0.55.17 languages',
  kind: 'script',
  storage: false,
  ts: true,
  code: "import { two } from './lib';\nimport data from './data.json';\nconst wasm: any = await host.wasm('add.wasm');\nreturn wasm.add(two, data.n);",
  files: { 'lib/index.ts': 'export const two: number = 2;', 'data.json': '{"n":8}', 'add.wasm': 'AGFzbQEAAAABBwFgAn9/AX8DAgEABwcBA2FkZAAACgkBBwAgACABags=' },
};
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
test('example packages install as verified packages', () => {
  for (const { file } of EXAMPLES) assert.ok(inspect(file, exampleZip(file)).summary, file);
});
test('the example kit adds through WASM and survives refused permissions', async () => {
  const out = compile(KIT.code, KIT.files, true);
  const g = await withStore(out.code, new Map(), out.files);
  await g.fire((await g.waitForNode((n) => n.title === 'Add one')).onPress);
  assert.ok(await g.waitForNode((n) => n.value === '1'));
  assert.deepEqual(g.errors, []);
});
test('the SDK document lists every reference call', () => {
  const doc = readFileSync(new URL('../docs/SDK.md', import.meta.url), 'utf8');
  const missing = REFERENCE.flatMap((g) => g.calls.map(([c]) => c)).filter((c) => !doc.includes(c.split('(')[0]!));
  assert.deepEqual(missing, []);
});
test('every test app parses, and the date control is validated', () => {
  for (const { app, apps } of CHECKS) for (const a of [...(app ? [app] : []), ...(apps ?? [])]) if (a.id !== 'test-05514-syntax') validateSources('main.js', a.code, a.files);
  const root = (value: unknown) => ({ version: 1, root: { type: 'datetime', title: 'At', value, onChange: 'h1' } });
  assert.equal(parseUi(root(0)).type, 'datetime');
  assert.throws(() => parseUi(root('now')), /value must be/);
});
test('updates open What\u2019s New, which links to tests only for vital checks', () => {
  assert.ok(readFileSync('app/index.tsx', 'utf8').includes("router.push('/whatsnew')"));
  assert.match(readFileSync('app/whatsnew.tsx', 'utf8'), /CHECKS\.some\(\(c\) => c\.vital\)/);
  assert.doesNotMatch(readFileSync('app/testing.tsx', 'utf8'), /NEWS/);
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
test('guests may start workers from packaged files only, and test apps show their console', () => {
  assert.match(guestHtml(''), /worker-src blob:;/);
  assert.match(guestHtml(''), /files, wasm, worker,/);
  for (const { app } of CHECKS) if (app && app.kind !== 'script') assert.ok(app.devMode, app.id);
});
test('public error codes and skill limits match the runtime', () => {
  const codes = (path: string) => /type ErrorCode = ([^;]+);/.exec(readFileSync(path, 'utf8'))?.[1];
  assert.equal(codes('sdk/host.d.ts'), codes('src/errors.ts'));
  const guide = readFileSync('docs/claude/skills/adhdmaxx-sdk/references/manifest-and-packaging.md', 'utf8');
  assert.ok(guide.includes(`ZIP package: ${mb(ZIP_MAX)}`) && guide.includes(`Unpacked package: ${mb(UNPACKED_MAX)}`));
});
test('the SDK distribution matches its sources', () => {
  for (const [name, text] of Object.entries(distribution())) assert.equal(readFileSync(`docs/claude/skills/adhdmaxx-sdk/${name}`, 'utf8'), text, `${name}: run npm run sdk`);
});
test('SDK docs have no duplicated trailing fragments and consistent kv limits', () => {
  const sdk = readFileSync('docs/SDK.md', 'utf8');
  const lines = sdk.split('\n').filter((l) => l.trim());
  // A botched edit can leave a sentence fragment duplicated on the following
  // lines; the byte-identity test cannot see it because both copies share it.
  const last = lines.at(-1)!;
  const prev = lines.at(-2) ?? '';
  assert.ok(!prev.endsWith(last), `trailing duplicate fragment: ${last}`);
  assert.ok(!last.endsWith(prev.slice(-20)), `trailing duplicated sentence tail in ${last}`);
  // kv values are bounded by the 10 MB call limit, not by the 200-char key cap.
  const kv = sdk.match(/^- .*host\.kv\.get.*$/m)?.[0] ?? '';
  assert.match(kv, /10 MB/);
  assert.match(kv, /Keys are at most 200 characters/);
  assert.ok(!/values at most 200 characters/.test(kv), kv);
});
