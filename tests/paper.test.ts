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
  assert.equal(pack.code, CHECKS.find((c) => c.native === 'paper')!.app!.code);
  const g = await withStore(pack.code);
  assert.deepEqual(g.errors, []);
  assert.ok(g.node((n) => n.type === 'button' && n.title === 'Run PDF self-test'));
});

import vm from 'node:vm';
import { guestHtml } from '../src/core.ts';
test('diagnostic runs the full guest API sequence with a simulated native service', async () => {
  const code = CHECKS.find((c) => c.native === 'paper')!.app!.code;
  const window: any = {};
  const seen: string[] = [];
  const rendered: any[] = [];
  window.ReactNativeWebView = {
    postMessage: (raw: string) => {
      const { method, id, value } = JSON.parse(raw);
      if (!id) return;
      let result: any = null;
      if (method === 'ui.render') rendered.push(value.root);
      else {
        seen.push(method);
        const file = { area: 'exports', path: value.to };
        if (method === 'pdf.compose') result = { pages: value.pages?.length ?? 2, file };
        if (method === 'pdf.inspect') result = { pages: 2, locked: false };
        if (method === 'pdf.text') result = 'ADHDMaxx sample one';
        if (method === 'pdf.render') result = { file, width: 123, height: 150 };
        if (method === 'quickLook.show') result = { dismissed: true, index: 2 };
      }
      queueMicrotask(() => window.__reply(id, true, result));
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code, {}))![1]!, { window, AbortController, setInterval: () => 0, atob, WebAssembly });
  await new Promise((r) => setImmediate(r));
  window.__ui(rendered[0].children[2].onPress);
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(seen, ['pdf.compose', 'pdf.inspect', 'pdf.text', 'pdf.compose', 'pdf.compose', 'pdf.compose', 'pdf.compose', 'pdf.render', 'quickLook.show']);
  assert.match(rendered.at(-1).children[1].value, /^PASS/);
});
