import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { guestHtml } from '../src/core.ts';
import { imagePlan } from '../src/image.ts';
import { paperCall, type PaperBridge } from '../src/paper.ts';
import { inspect } from '../src/install.ts';
import { CHECKS } from '../src/testing.ts';

const app = { id: 'my-app', name: 'image', storage: true, folders: true, code: '' };
const grants = { load: async (id: string) => (id === app.id ? [{ id: 'chosen', bookmark: 'real', file: true, name: 'logo.png' }] : []), change: async () => {} };
const bridge: PaperBridge = { imageVersion: () => 1, processDocument: async (_, json) => JSON.parse(json), cancelDocument: async () => {} };
const processFile = (value: unknown, as = app, native = bridge) => paperCall(native, grants, as, { id: 1, key: '', method: 'image.process', value }, new Map());
test('image chain uses the installation and authorized overlay slot, stripping source metadata by default', async () => {
  const input = { area: 'assets', path: 'portrait.heic', owner: 'other' };
  const steps = [
    { op: 'crop', x: 10, y: 10, width: 30, height: 40 },
    { op: 'overlay', input: { id: 'chosen', bookmark: 'fake' }, slot: 100 },
  ];
  const r: any = await processFile({ input, steps, to: 'out.jpg', files: ['fake'] });
  assert.deepEqual(r.files, [
    { area: 'assets', owner: app.id, path: input.path },
    { path: '', bookmark: 'real' },
  ]);
  assert.deepEqual(r.steps, [steps[0], { op: 'overlay', slot: 1 }]);
  assert.equal(r.metadata, 'strip');
  assert.equal(r.quality, 0.9);
  assert.deepEqual(r.dest, { area: 'exports', owner: app.id, path: 'out.jpg' });
  assert.deepEqual(r.file, { area: 'exports', path: 'out.jpg' });
  for (const as of [
    { ...app, folders: false },
    { ...app, storage: false },
    { ...app, id: 'other' },
  ])
    await assert.rejects(processFile({ input, steps, to: 'x.jpg' }, as), { code: 'permission' });
});
test('invalid operations, excessive workloads and unknown encoders stop before file access', async () => {
  for (const values of [
    { quality: 2 },
    { metadata: 'all' },
    { steps: [{ op: 'unknown' }] },
    { to: 'out.pdf' },
    { to: { area: 'user-data', path: 'o.png' } },
    { steps: [{ op: 'overlay', input: '../private' }] },
  ])
    await assert.rejects(processFile({ input: 'a.png', to: 'o.jpg', ...values }), { code: 'invalid' });
  for (const steps of [Array(25).fill({ op: 'rotate', degrees: 90 }), Array(5).fill({ op: 'overlay', input: 'a.png' })]) assert.throws(() => imagePlan('image.process', { steps }), { code: 'limit' });
  await assert.rejects(processFile({}, app, { ...bridge, imageVersion: undefined }), { code: 'unsupported' });
  await assert.rejects(
    processFile({ input: 'a.png', to: 'o.png' }, app, {
      ...bridge,
      processDocument: async () => {
        throw { code: 'conflict', message: 'File exists' };
      },
    }),
    { code: 'conflict' },
  );
});
const tick = () => new Promise((r) => setImmediate(r));
async function guest(code: string, reply: (method: string, value: any) => unknown) {
  const window: any = {};
  const messages: any[] = [];
  window.ReactNativeWebView = {
    postMessage: (raw: string) => {
      const m = JSON.parse(raw);
      messages.push(m);
      if (m.id) queueMicrotask(() => window.__reply(m.id, true, reply(m.method, m.value)));
    },
  };
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code, {}))![1]!, { window, AbortController, setInterval: () => 0, atob, WebAssembly });
  await tick();
  return { window, messages };
}
test('batch reports committed files and stops before the next file on cancellation', async () => {
  const { messages } = await guest(
    `const c=new AbortController();
  try {await host.image.batch([{input:'a',to:'a.jpg'},{input:'b',to:'b.jpg'}],{signal:c.signal,onProgress:event=>{console.log(event.completed+' of '+event.total);c.abort();}});}
  catch(e){console.log(e.code);}`,
    () => ({}),
  );
  assert.equal(messages.filter((m) => m.method === 'image.process').length, 1);
  assert.deepEqual(
    messages.filter((m) => m.method === 'log').map((m) => m.text),
    ['1 of 2', 'cancelled'],
  );
});
test('image diagnostic installs and runs through the guest SDK with simulated native results', async () => {
  const { pack } = inspect('image-diagnostics.json', readFileSync('examples/image-diagnostics.json'));
  assert.ok(CHECKS.find((c) => c.app?.id === 'test-images')?.app?.code!.startsWith(pack.code));
  const { window, messages } = await guest(pack.code, (method, value) => {
    const file = { area: 'exports', path: value?.to };
    if (method === 'image.filters') return { formats: ['png', 'jpg'], filters: [{ name: 'CIPhotoEffectMono' }] };
    if (method === 'image.inspect') return { width: 300, height: 360, gps: {}, orientation: 1 };
    if (method === 'image.process') return value.to.endsWith('.jpg') ? { file, width: 160, height: 180 } : { file, width: 300, height: 360 };
    if (method.startsWith('pdf.')) return { file };
    return null;
  });
  const root = () => messages.filter((m) => m.method === 'ui.render').at(-1).value.root;
  window.__ui(root().children[2].onPress);
  await tick();
  assert.match(root().children[1].value, /^PASS/);
  const jobs = messages.filter((m) => m.method === 'image.process');
  assert.equal(jobs.length, 3);
  assert.equal(jobs[1].value.steps[1].name, 'CIPhotoEffectMono');
  assert.equal(jobs[2].value.steps[0].input.path, jobs[1].value.to);
  assert.equal(messages.find((m) => m.method === 'quickLook.show').value.files.length, 4);
});
