import { bluetoothCall, type BluetoothBridge } from '../src/bluetooth.ts';
import { sshCall } from '../src/ssh.ts';
import { mcpCall } from '../src/mcp.ts';
import { gitCall } from '../src/git.ts';
import { networkCall, SERVICE_TYPES, type NetworkBridge } from '../src/network.ts';
import { netSocket, netStream, type Socket } from '../src/stream.ts';
import { denied, guestHtml, LOCKDOWN } from '../src/core.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { createEvents } from '../src/events.ts';

import { netFetch } from '../src/net.ts';
import { createDialogs } from '../src/dialogs.ts';
import { reply, coded } from './support/helpers.ts';

test('network reaches any host over http or https, without a permission', async () => {
  const run = (url: string) => netFetch(url, {}, async () => reply(url), new AbortController());
  for (const good of ['https://A.com/x?y', 'http://a.com', 'https://evil.com/']) assert.equal((await run(good)).status, 200);
  for (const bad of ['ftp://a.com', 'file:///etc/hosts', 'https://a.com@evil.com']) await assert.rejects(run(bad), { code: 'invalid' });
  assert.equal(denied({ storage: false }, 'net.fetch'), null);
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
  assert.deepEqual([reads, stopped], [101, true]);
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
test('requests report timeout settings and network failures by code', async () => {
  const fail = async () => {
    throw new TypeError('Network request failed');
  };
  await assert.rejects(netFetch('https://a.com/', {}, fail, new AbortController()), { code: 'network' });
  await assert.rejects(netFetch('https://a.com/', { timeout: 5 }, fail, new AbortController()), { code: 'invalid' });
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

test('a socket detaches its handlers before closing even if onclose fires synchronously', async () => {
  let closed = 0;
  const socket: Socket = {
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    send() {},
    close() {
      closed++;
      if (closed === 1) socket.onclose?.({});
    },
  };
  const abort = new AbortController();
  const pending = netSocket('wss://example.org', {}, () => socket, abort);
  socket.onopen?.();
  const session = await pending;
  session.close();
  abort.abort();
  assert.equal(closed, 1);
  assert.equal(socket.onmessage, null);
  assert.equal(await session.read(undefined), null);
});

test('an oversized socket message is rejected before it enters the read queue', async () => {
  const socket: Socket = { onopen: null, onmessage: null, onerror: null, onclose: null, send() {}, close() {} };
  const pending = netSocket('wss://example.org', {}, () => socket, new AbortController());
  socket.onopen?.();
  const session = await pending;
  socket.onmessage?.({ data: 'a'.repeat(5_000_001) });
  await assert.rejects(session.read(undefined), { code: 'limit' });
});

test('redirects and late stream headers release discarded bodies', async () => {
  let cancelled = 0;
  const body = {
    getReader: () => ({
      read: async () => ({ done: true }),
      cancel: async () => {
        cancelled++;
      },
    }),
  };
  const moved = { ...reply('https://a.org'), status: 302, body, headers: new Map([['location', 'https://b.org']]) };
  await netFetch('https://a.org', {}, async (url) => (url === moved.url ? moved : reply(url)), new AbortController());
  assert.equal(cancelled, 1);
  const abort = new AbortController();
  await assert.rejects(
    netStream(
      'https://a.org',
      {},
      async (url) => {
        abort.abort();
        return { ...reply(url), body };
      },
      abort,
    ),
    { code: 'cancelled' },
  );
  assert.equal(cancelled, 2);
});

test('stream fallback reports over-limit text instead of returning a truncated success', async () => {
  const { session } = await netStream('https://a.org', {}, async (url) => ({ ...reply(url), text: async () => 'x'.repeat(10_000_001) }), new AbortController());
  await assert.rejects(session.read(undefined), { code: 'limit' });
});

test('closing streams and reaching EOF remove guest abort listeners', async () => {
  const methods: string[] = [];
  const window: any = {
    ReactNativeWebView: {
      postMessage(raw: string) {
        const m = JSON.parse(raw);
        methods.push(m.method);
        if (m.id) queueMicrotask(() => window.__reply(m.id, true, m.method === 'net.stream' ? { id: String(m.id) } : null));
      },
    },
  };
  const code =
    "const c=new AbortController();const a=await host.stream('https://a.org',{signal:c.signal});await a.cancel();const b=await host.stream('https://a.org',{signal:c.signal});await b.read();c.abort()";
  vm.runInNewContext(/<script>([\s\S]*)<\/script>/.exec(guestHtml(code))![1]!, { window, AbortController, setInterval: () => 0 });
  await new Promise((done) => setImmediate(done));
  assert.deepEqual(methods, ['net.stream', 'net.close', 'net.stream', 'net.read', 'done']);
});
