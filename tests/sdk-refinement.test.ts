import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { strToU8, zipSync } from 'fflate';
import ts from 'typescript';
import { parseZip } from '../src/pack.ts';
import { CAPABILITIES, guestHtml, packageMeta, parseEvent, unavailable } from '../src/core.ts';
import { headlessProgram } from '../src/headless.ts';
import { documentRequests, paperCall } from '../src/paper.ts';

/** Runs guest code against a fake host; `answer` gives each call its reply. */
const run = (code: string, answer: (m: any) => unknown = () => null, refuse: () => boolean = () => false) =>
  new Promise<any>((done, fail) => {
    const sent: any[] = [];
    const window: any = {};
    const timer = setTimeout(() => fail(Error('Guest did not finish')), 3000);
    window.ReactNativeWebView = {
      postMessage: (raw: string) => {
        const m = parseEvent(raw) as any;
        if (!m) return;
        if (m.method === 'done' || m.method === 'error') {
          clearTimeout(timer);
          return done({ result: m.result ?? m.text, sent });
        }
        if (!('id' in m)) return;
        sent.push(m);
        queueMicrotask(() => {
          const value = answer(m);
          window.__reply(m.id, !refuse(), value);
        });
      },
    };
    vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, setInterval: () => 0, setTimeout, AbortController });
  });

test('large SSH, git and MCP payloads pass the guest, as they pass the host', async () => {
  const { result, sent } = await run(`const big = 'x'.repeat(200000);
    await host.ssh.write({ data: big }); await host.git.write({ data: big }); await host.mcp.call({ arguments: { big } });
    return 'sent';`);
  assert.equal(result, 'sent');
  assert.deepEqual(sent.map((m: any) => m.method), ['ssh.write', 'git.write', 'mcp.call']);
});

test('the guest and host agree on the size limit of every method', async () => {
  const methods = Object.values(CAPABILITIES).flatMap((c) => [...c.methods] as string[]);
  const big = JSON.stringify('x'.repeat(200_000));
  const guest = /const data = \/(.*)\/\.test\(method\);/.exec(guestHtml(''))![1]!;
  for (const method of methods.filter((m) => m !== 'ui.render')) {
    const host = parseEvent(`{"id":1,"method":"${method}","key":"","value":${big}}`) !== null;
    assert.equal(new RegExp(guest).test(method), host, method);
  }
});

test('an aborted stream or socket never reads as a clean end', async () => {
  for (const [open, read] of [['stream', 'read'], ['socket', 'receive']]) {
    const url = open === 'socket' ? 'wss://a.com' : 'https://a.com';
    const { result } = await run(
      `const c = new AbortController(); const s = await host.${open}('${url}', { signal: c.signal }); c.abort();
       try { return 'ended ' + await s.${read}(); } catch (e) { return e.code; }`,
      (m) => (m.method === `net.${open}` ? { id: '1' } : null),
    );
    assert.equal(result, 'cancelled', open);
  }
});

test('an abort during a waiting read rejects even if the host answers with an end', async () => {
  const { result } = await run(
    `const c = new AbortController(); const s = await host.stream('https://a.com', { signal: c.signal });
     const waiting = s.read(); c.abort();
     try { return 'ended ' + await waiting; } catch (e) { return e.code; }`,
    (m) => (m.method === 'net.stream' ? { id: '1' } : null),
  );
  assert.equal(result, 'cancelled');
});

test('a call refused in the guest still uses its id, so an abort cannot hit the next request', async () => {
  const { sent } = await run(`const c = new AbortController();
    const refused = host.fetch('https://a.com', { body: 'x'.repeat(11000000), signal: c.signal });
    const other = host.fetch('https://b.com');
    c.abort();
    await refused.catch(() => {}); await other; return 1;`);
  const other = sent.find((m: any) => m.method === 'net.fetch');
  const abort = sent.find((m: any) => m.method === 'net.abort');
  assert.notEqual(abort.key, String(other.id));
});

test('pdf helpers reject bad lists, and split checks every part before writing', async () => {
  const { result, sent } = await run(`const codes = [];
    for (const call of [() => host.pdf.create('x', 'a.pdf'), () => host.pdf.extract('a.pdf', 0, 'b.pdf'), () => host.pdf.split('a.pdf', [{ pages: [0], to: 'b.pdf' }, { to: 'c.pdf' }])])
      await call().catch((e) => codes.push(e.code));
    return codes.join();`);
  assert.equal(result, 'invalid,invalid,invalid');
  assert.deepEqual(sent, []);
});

test('requires is not met by a capability this build lacks', () => {
  const had = unavailable.has('folders');
  unavailable.add('folders');
  try {
    assert.throws(() => packageMeta({ requires: { folders: 1 } }), /Needs folders 1; this ADHDMaxx has none/);
    assert.ok(packageMeta({ requires: { storage: 1 } }));
  } finally {
    if (!had) unavailable.delete('folders');
  }
});

test('document work is marked so it does not use a network slot', async () => {
  const requests = new Map<number, AbortController>();
  let marked = false;
  const bridge = {
    processDocument: async () => {
      marked = documentRequests.has(requests.get(1)!);
      return {};
    },
    cancelDocument: async () => {},
  };
  await paperCall(bridge, { load: async () => [], change: async () => {} }, { id: 'a', name: 'A', code: '', storage: true }, { id: 1, method: 'pdf.inspect', key: '', value: { files: ['a.pdf'] } }, requests);
  assert.ok(marked);
  assert.match(readFileSync('src/host-call.ts', 'utf8'), /networkOpen\(requests\) >= NET_OPEN_MAX/);
});

const background = (code: string, status = 200, answer = true) =>
  new Promise<string>((done) => {
    const native = {
      log() {},
      notify() {},
      timer: (_ms: number, fn: () => void) => setTimeout(fn, 5),
      fetch: (_: string, back: (r: string) => void) => void (answer && back(JSON.stringify({ status, headers: {}, body: '{"a":1}' }))),
      done: (out: string, error: string) => done(out || error),
    };
    (0, eval)(headlessProgram({ code, ts: false }))(native, null);
  });

test('a background script detects no capabilities and reads fetch like the app does', async () => {
  assert.equal(await background('return [host.version, typeof host.capabilities.kv, typeof host.files.a].join()'), '1,undefined,undefined');
  const fetch = "const r = await host.fetch('https://a.com'); ";
  assert.equal(await background(`${fetch}return String(r.json().a)`), '1');
  assert.equal(await background(`${fetch}return String((await r.json()).a)`), '1');
  assert.equal(await background(`${fetch}return await r.text()`), '{"a":1}');
});

test('a background fetch refuses a redirect mode it cannot honour and keeps its timeout', async () => {
  const call = (init: string) => `try { await host.fetch('https://a.com', ${init}); return 'ok' } catch (e) { return e.code }`;
  assert.equal(await background(call("{ redirect: 'error' }")), 'unsupported');
  assert.equal(await background(call('{ timeout: 5 }')), 'invalid');
  assert.equal(await background(call('{ timeout: 1000 }'), 200, false), 'timeout');
});

/** Strict type errors of `source`, written beside the SDK declarations. */
function typeErrors(source: string): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'sdk-types-'));
  try {
    const file = join(dir, 'app.ts');
    writeFileSync(file, `${source}\nexport {};\n`);
    const program = ts.createProgram([file, resolve('sdk/globals.d.ts'), resolve('sdk/modules.d.ts')], {
      strict: true,
      noEmit: true,
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
      types: [],
    });
    return ts.getPreEmitDiagnostics(program).map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' '));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('a mini-app type-checks against the published declarations without casts', () => {
  assert.deepEqual(
    typeErrors(`import * as ui from 'sdk/ui';
      const saved = await host.storage.get<{ n: number }>('k');
      const n: number = saved?.n ?? 0;
      const rows = await host.sql.query<{ id: number }>('SELECT 1');
      const id: number | undefined = rows.rows[0]?.id;
      const out = await host.run.call<string>('s');
      if (out.status === 'ok') { const text: string = out.result; void text; }
      const body = (await host.fetch('https://a.com')).json<{ a: string }>().a;
      const version: number = host.capabilities.ssh;
      const newer = host.capabilities.ssh >= 2 && host.capabilities['anything'] === 1;
      await host.permissions.request('net:a.com');
      // @ts-expect-error a UiNode is not a number, so sdk/ui is really typed
      const wrong: number = ui.title('x');
      // @ts-expect-error result is null unless the call succeeded
      const early: string = out.result;
      void [n, id, body, version, newer, wrong, early];`),
    [],
  );
});

test('the typed capability names are exactly the registry', () => {
  const union = /export type CapabilityName =([^;]+);/.exec(readFileSync('sdk/host.d.ts', 'utf8'))![1]!;
  assert.deepEqual([...union.matchAll(/'(\w+)'/g)].map((m) => m[1]).sort(), Object.keys(CAPABILITIES).sort());
});

test('TypeScript examples in the SDK document compile', () => {
  const blocks = [...readFileSync('docs/SDK.md', 'utf8').matchAll(/```ts\n([\s\S]*?)```/g)].map((m) => m[1]!);
  assert.ok(blocks.length >= 4);
  for (const block of blocks) assert.deepEqual(typeErrors(block), [], block);
});

test('a nested entry with a path relative to its old folder is refused with the right path', () => {
  const zip = (code: string) => zipSync({ 'manifest.json': strToU8('{"manifest":1,"name":"n","entry":"src/app.js"}'), 'src/app.js': strToU8(code), 'src/x.js': strToU8('exports.n = 1;') });
  assert.throws(() => parseZip(zip("return require('./x').n;")), /Write '\.\/src\/x\.js'/);
  assert.equal(parseZip(zip("return require('./src/x').n;")).name, 'n');
});

test('a split that fails partway reports what it wrote', async () => {
  let calls = 0;
  const { result } = await run(
    `try { await host.pdf.split('a.pdf', [{ pages: [0], to: 'b.pdf' }, { pages: [1], to: 'c.pdf' }]); } catch (e) { return e.completed.length; }`,
    () => (++calls === 2 ? undefined : { pages: 1 }),
    () => calls === 2,
  );
  assert.equal(result, '1');
});
