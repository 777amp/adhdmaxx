import { patchApp, copyApp, guestHtml, packageMeta, parseImport, unsupported } from '../src/core.ts';
import { wasmName, renameFile, checkFiles, decodeText, parseZip, readAsset, readPackage, zipApp } from '../src/pack.ts';
import { setMember, repair } from '../src/workspaces.ts';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { inspect, installInto, versionChange, validateSources, findInstalled, rollback, updateApp, updateSummary, permissionReview, uninstall } from '../src/install.ts';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { CDN, collect, urlFor } from '../src/npm.ts';
import { compilePlace } from '../src/logs.ts';
import { FILE_COUNT_MAX, UNPACKED_MAX } from '../src/limits.ts';
import { exampleZip } from '../src/examples.ts';
import { runGuest, fixture } from './support/helpers.ts';

test('import accepts scripts and v1 packages only', () => {
  assert.deepEqual(parseImport('a.js', '1'), { name: 'a', code: '1' });
  assert.deepEqual(parseImport('p.json', '{"manifest":1,"name":"P","code":"2","storage":true}'), { name: 'P', code: '2' });
  assert.throws(() => parseImport('p.json', '{"manifest":2,"name":"P","code":""}'));
  assert.throws(() => parseImport('a.py', ''));
});
test('zip packages round trip and reject unsafe paths', () => {
  const app = { name: 'A', code: 'console.log(1)', files: { 'ui/a.css': 'b{}' }, folder: 'F', tags: ['t'] };
  assert.deepEqual(parseZip(zipApp(app)), app);
  assert.throws(() => parseZip(zipApp({ ...app, files: { '../x.js': '' } })), /not allowed/);
  assert.throws(() => parseZip(zipApp({ ...app, files: { 'big.json': ' '.repeat(UNPACKED_MAX) } })), /too large/);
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
test('npm packages are fetched once each and linked by URL', async () => {
  const pages: Record<string, string> = { [urlFor('x')]: "export * from '/x.mjs';", [`${CDN}/x.mjs`]: 'export const a = 1;' };
  const out = await collect("require('x'); require('x'); require('sdk/ui')", {}, async (u) => pages[u]!);
  assert.deepEqual([Object.keys(out.mods).length, Object.keys(out.alias)], [2, ['x']]);
});
test('export refuses what import would, and the root manifest wins', () => {
  assert.throws(() => zipApp({ name: 'n', code: '1', files: { 'a.js': '€'.repeat(UNPACKED_MAX / 3) } }), /too large/);
  assert.throws(() => zipApp({ name: 'n', code: 'x'.repeat(UNPACKED_MAX + 1) }), /too large to export/);
  assert.equal(parseZip(zipApp({ name: 'n', code: '1', files: { 'd/manifest.json': '{}' } })).name, 'n');
});
test('saves patch the stored app, wasm names are valid, members do not overwrite', () => {
  const stored = [{ id: 'a', name: 'n', code: '1', storage: false, launcher: false }];
  assert.deepEqual(patchApp(stored, 'a', { code: '2' }), [{ ...stored[0], code: '2' }]);
  assert.equal(wasmName('add.wasm', ''), 'add_wasm');
  assert.equal(wasmName('2024.wasm', ''), 'wasm_2024_wasm');
  assert.equal(wasmName('a-b.wasm', 'const a_b_wasm = 1;'), 'a_b_wasm_2');
  assert.deepEqual(setMember(setMember([], 'a', true), 'b', true), ['a', 'b']);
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
test('requires refuses newer capabilities; old packages still import', () => {
  assert.deepEqual(packageMeta({ requires: { ui: 4 } }).requires, { ui: 4 });
  assert.throws(() => packageMeta({ requires: { ui: 99 } }), /Update ADHDMaxx/);
  assert.throws(() => packageMeta({ requires: { camera: 1 } }), /has none/);
  for (const file of readdirSync('examples').filter((f) => f.endsWith('.json'))) assert.ok(parseImport(file, readFileSync(`examples/${file}`, 'utf8')).code);
  assert.deepEqual(parseImport('old.json', '{"manifest":1,"name":"Old","code":"return 1"}'), { name: 'Old', code: 'return 1' });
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
test('packages far past the old limits import, and the new ones still hold', () => {
  const files = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`d/${i}.json`, '1']));
  assert.equal(Object.keys(parseZip(zipApp({ name: 'n', code: '1', files: files(FILE_COUNT_MAX) })).files).length, FILE_COUNT_MAX);
  assert.throws(() => zipApp({ name: 'n', code: '1', files: files(FILE_COUNT_MAX + 1) }), /Too many files/);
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
