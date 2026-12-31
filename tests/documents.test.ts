import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { documents, documentCall, migrateFiles, namespace, project, review, type WorkspaceIO } from '../src/documents.ts';

const app = { id: 'one', name: 'Test', code: 'console.log("✅")', storage: true, secrets: true, files: { 'lib/util.js': 'const n = 3;' } };
function mock() {
  const disk = new Map<string, Record<string, string>>();
  const records = new Map<string, string>();
  let n = 0;
  const io: WorkspaceIO = async (op, path, expected, files) => {
    if (op === 'list') return Object.fromEntries([...disk.keys()].map((k) => [k, 'project']));
    const current = disk.get(path) ?? {};
    if (op === 'read') return { ...current };
    assert.equal(expected, current[''] ?? '');
    const revision = String(++n);
    disk.set(path, { ...files, '': revision });
    return { '': revision };
  };
  return { io, disk, records, store: documents(io, async (k) => records.get(k) ?? null) };
}
test('clean Expo configuration exposes Documents', () => {
  const plist = JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.infoPlist;
  assert.equal(plist.UIFileSharingEnabled, true);
  assert.equal(plist.LSSupportsOpeningDocumentsInPlace, true);
});
test('migration retries after interruption before pointer commit and keeps grants private', async () => {
  const { store, disk, records } = mock();
  records.set('src:one', JSON.stringify({ code: app.code, files: app.files }));
  const first = await store.save(app);
  assert.equal(first, await store.save(app));
  records.set('src:one', first);
  assert.equal(disk.size, 1);
  assert.equal(JSON.parse(first).code, undefined);
  assert.deepEqual(await store.read(first), { code: app.code, files: app.files, previous: undefined });
  const tree = disk.get('mini-apps/one')!;
  assert.equal(review(tree).code, app.code);
  assert.doesNotMatch(atob(tree['manifest.json']!), /secrets|storage/);
});
test('edits block execution and stale saves, deletion and rename surface for review', async () => {
  const { store, disk, records, io } = mock();
  const saved = await store.save(app);
  records.set('src:one', saved);
  const old = disk.get('mini-apps/one')!;
  disk.delete('mini-apps/one');
  assert.equal((await store.changes([app]))[0].missing, true);
  disk.set('mini-apps/new', old);
  assert.equal((await store.changes([app]))[0].id, 'one');
  disk.delete('mini-apps/new');
  await io('write', 'mini-apps/one', '', project({ ...app, code: 'alert(1)' }));
  await assert.rejects(store.read(saved), /Review/);
  await assert.rejects(store.save({ ...app, code: 'stale' }), /conflict/);
  assert.equal((await store.changes([app]))[0].path, 'mini-apps/one');
});
test('loose script discovery, invalid source and bad paths', () => {
  assert.equal(review({ 'main.ts': btoa('const n: number=1;') }, 'scripts/test.ts').kind, 'script');
  assert.throws(() => review(project({ ...app, code: 'const =' })));
  for (const id of ['../two', '/tmp', '..', 'a/b']) assert.throws(() => namespace(id));
});
test('legacy fs migration is repeatable and namespaced, conflicts preserve disk', async () => {
  const { io } = mock();
  const migrate = () => migrateFiles(io, 'user-data/one', { 'lib/a': 'abc' });
  await migrate();
  await migrate();
  assert.equal(await documentCall(io, 'two', 'fs.read', 'lib/a'), null);
  await documentCall(io, 'one', 'fs.append', 'lib/a', 'd');
  await assert.rejects(migrate(), /conflict/);
  assert.equal(await documentCall(io, 'one', 'fs.read', 'lib/a', { offset: 1, length: 3 }), 'bcd');
  await assert.rejects(documentCall(io, 'two', 'fs.write', '../one/test', 'bad'));
});
test('two identical copies cannot claim a missing installation by directory order', async () => {
  const { store, disk, records } = mock();
  records.set('src:one', await store.save(app));
  const original = disk.get('mini-apps/one')!;
  disk.clear();
  disk.set('mini-apps/a', original);
  disk.set('mini-apps/b', original);
  const changes = await store.changes([app]);
  assert.deepEqual(
    changes.filter((change) => change.id).map((change) => change.path),
    ['mini-apps/one'],
  );
  assert.equal(changes.find((change) => change.id)?.missing, true);
});
test('user data preserves valid filenames inherited from Object.prototype', async () => {
  const { io } = mock();
  await documentCall(io, 'one', 'fs.write', '__proto__', 'note');
  assert.equal(await documentCall(io, 'one', 'fs.read', '__proto__'), 'note');
});
