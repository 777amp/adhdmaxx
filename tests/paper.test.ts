import vm from 'node:vm';
import { guestHtml } from '../src/core.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paperCall, type PaperBridge } from '../src/paper.ts';
import { inspect } from '../src/install.ts';
import { CHECKS } from '../src/testing.ts';
import { withStore } from './support/helpers.ts';
import type { Request } from '../src/core.ts';
const app = { id: 'local-one', name: 'Documents', storage: true, folders: true, code: '' };
const store = {
  load: async (id: string) =>
    id === app.id
      ? [
          { id: 'folder', name: 'shared', bookmark: 'trusted' },
          { id: 'single', name: 'a', file: true, bookmark: 'singleFile' },
        ]
      : [],
  change: async () => {},
};
const mock: PaperBridge = { processDocument: async (_, s) => JSON.parse(s), cancelDocument: async () => {} };
const run = (method: Request['method'], value: unknown, as = app, bridge: PaperBridge | null = mock, requests = new Map<number, AbortController>()) =>
  paperCall(bridge, store, as, { method, value, id: 1, key: '' }, requests);
test('PDF input/output paths stay under the workspace installation', async () => {
  const r: any = await run('pdf.render', { files: ['in.pdf'], to: 'out.png', page: 1 });
  assert.deepEqual(r.files, [{ area: 'documents', owner: app.id, path: 'in.pdf' }]);
  assert.deepEqual(r.dest, { area: 'exports', owner: app.id, path: 'out.png' });
  assert.deepEqual(r.file, { area: 'exports', path: 'out.png' });
  assert.equal(r.page, 1);
  await assert.rejects(run('pdf.inspect', { files: ['in.pdf'] }, { ...app, storage: false }), { code: 'permission' });
  await assert.rejects(run('pdf.inspect', { files: ['in.pdf'] }, app, null), { code: 'unsupported' });
});
test('picker references resolve per installation and ignore fake bookmark and owner fields', async () => {
  const refs = [
    { id: 'single', bookmark: 'fake' },
    { id: 'folder', path: 'test/a.docx' },
    { area: 'user-data', path: 'notes.txt', owner: 'other' },
  ];
  const r: any = await run('quickLook.show', { files: refs, index: 1 });
  assert.deepEqual(r.files, [
    { bookmark: 'singleFile', path: '' },
    { bookmark: 'trusted', path: 'test/a.docx' },
    { area: 'user-data', owner: app.id, path: 'notes.txt' },
  ]);
  assert.equal(r.index, 1);
  for (const as of [
    { ...app, id: 'other' },
    { ...app, folders: false },
  ])
    await assert.rejects(run('quickLook.show', { files: refs }, as), { code: 'permission' });
  for (const bad of ['../test', '/abs', 'a//b', 'dir/./b', { id: 'single', path: 'x' }, { id: 'folder', path: '../x' }]) await assert.rejects(run('pdf.text', { files: [bad] }), { code: 'invalid' });
  for (const to of ['out.png', { id: 'single' }, { area: 'user-data', path: 'o.pdf' }]) await assert.rejects(run('pdf.compose', { files: [], pages: [{ text: 'a' }], to }), { code: 'invalid' });
});
test('cancelling a running preview closes only its native job and removes the request', async () => {
  const requests = new Map<number, AbortController>();
  let token = '';
  let reject!: (e: unknown) => void;
  const bridge: PaperBridge = {
    processDocument: (id) =>
      new Promise((_, no) => {
        token = id;
        reject = no;
      }),
    cancelDocument: async (id) => {
      assert.equal(id, token);
      reject({ code: 'cancelled', message: 'Stopped' });
    },
  };
  const p = run('quickLook.show', { files: ['test.txt'] }, app, bridge, requests);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(token);
  requests.get(1)!.abort();
  await assert.rejects(p, { code: 'cancelled' });
  assert.equal(requests.size, 0);
});
test('document diagnostic installs, matches the built-in check and renders the test controls', async () => {
  const { pack } = inspect('document-diagnostics.json', readFileSync('examples/document-diagnostics.json'));
  assert.ok(CHECKS.find((c) => c.app?.id === 'test-documents')!.app!.code.startsWith(pack.code));
  const g = await withStore(pack.code);
  assert.deepEqual(g.errors, []);
  assert.ok(g.node((n) => n.type === 'button' && n.title === 'Run PDF self-test'));
});

/** Runs the Testing check as the app would, answering host calls; gives what it returns and calls. */
async function selfTest(preview: () => [boolean, unknown, string?], shown = true) {
  const check = CHECKS.find((c) => c.app?.id === 'test-documents')!;
  const seen: string[] = [];
  const window: any = {};
  let finish!: (result: string) => void;
  const done = new Promise<string>((resolve) => (finish = resolve));
  window.ReactNativeWebView = {
    postMessage: (raw: string) => {
      const { method, id, value, result: returned } = JSON.parse(raw);
      if (method === 'done') finish(returned);
      if (!id) return;
      let reply: [boolean, unknown, string?] = [true, null];
      if (method === 'ui.confirm') reply = [true, shown];
      else if (method !== 'ui.render') {
        seen.push(method);
        const file = { area: 'exports', path: value?.to };
        if (method === 'pdf.compose') reply = [true, { pages: value.pages?.length ?? 2, file }];
        if (method === 'pdf.inspect') reply = [true, { pages: 2, locked: false }];
        if (method === 'pdf.text') reply = [true, 'ADHDMaxx sample one'];
        if (method === 'pdf.render') reply = [true, { file, width: 123, height: 150 }];
        if (method === 'quickLook.show') reply = preview();
        if (method === 'folders.pickFile') reply = [true, { id: 'g', name: 'office-sample.docx', file: true }];
      }
      queueMicrotask(() => window.__reply(id, ...reply));
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(check.app!.code, {}))![1]!, {
    window,
    AbortController,
    setInterval: () => 0,
    setTimeout: (run: () => void) => queueMicrotask(run),
    atob,
    WebAssembly,
  });
  const result = await done;
  return { check, seen, result, mark: check.judge!([{ status: 'ok', output: result, session: 'a' }]) };
}

test('the PDF check runs by itself, then opens the file picker', async () => {
  const { seen, result, mark } = await selfTest(() => [true, { dismissed: true, index: 2 }]);
  assert.deepEqual(seen, [
    'pdf.compose',
    'pdf.inspect',
    'pdf.text',
    'pdf.compose',
    'pdf.compose',
    'pdf.compose',
    'pdf.compose',
    'pdf.render',
    'quickLook.show',
    'folders.pickFile',
    'quickLook.show',
    'folders.remove',
  ]);
  assert.match(result, /^PASS \| self-test: PASS.*picked: office-sample\.docx · dismissed true \| content shown: yes$/);
  assert.equal(mark, 'pass');
});

test('a failed preview reaches the report with its reason', async () => {
  const { result, mark } = await selfTest(() => [false, 'Preview presentation failed', 'failed']);
  assert.match(result, /^FAILED \| self-test: failed · Preview presentation failed \(after: Swipe through/);
  assert.equal(mark, 'fail');
});

test('previews that show no content fail the check', async () => {
  const { result, mark } = await selfTest(() => [true, { dismissed: true, index: 0 }], false);
  assert.match(result, /^FAILED.*content shown: no$/);
  assert.equal(mark, 'fail');
});
test('an incompatible image version is rejected before dispatch', async () => {
  await assert.rejects(run('image.filters', {}, app, { ...mock, imageVersion: () => 2 }), { code: 'unsupported' });
});
test('a destination with implicit exports can be used directly in Quick Look', async () => {
  const { file } = (await run('pdf.compose', { files: [], pages: [{ text: 'one' }], to: { path: 'one.pdf' } })) as any;
  const preview = (await run('quickLook.show', { files: [file] })) as any;
  assert.deepEqual(preview.files, [{ area: 'exports', owner: app.id, path: 'one.pdf' }]);
});

test('a late cancelled preview cannot unregister a replacement request', async () => {
  const requests = new Map<number, AbortController>();
  const previous = run('quickLook.show', { files: ['a.pdf'] }, app, mock, requests);
  requests.get(1)!.abort();
  const replacement = new AbortController();
  requests.set(1, replacement);
  await assert.rejects(previous, { code: 'cancelled' });
  assert.equal(requests.get(1), replacement);
});
