/** Fakes and fixtures used by more than one test file. */
import { denied, guestHtml, parseEvent, parseImport, unsupported } from '../../src/core.ts';
import { compile } from '../../src/compile.ts';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { strToU8, zipSync } from 'fflate';
import { fsApply, storageApply } from '../../src/fs.ts';
import { createEvents } from '../../src/events.ts';
import { notifyCall, type Notifier } from '../../src/notify.ts';
import { parseUi } from '../../src/ui-schema.ts';
import { grantKeys, withGrants } from '../../src/permissions.ts';
import { deviceCall, type Native } from '../../src/device.ts';
import { netFetch } from '../../src/net.ts';
import { secretCall, type Vault } from '../../src/secrets.ts';
import { createDialogs, type Dialogs } from '../../src/dialogs.ts';
import { parseProgress } from '../../src/run-sdk.ts';
import { type Check } from '../../src/testing.ts';

export const runGuest = async (code: string, files: Record<string, string> = {}) => {
  const js = /<script>([\s\S]*)<\/script>/.exec(guestHtml(code, files))![1]!;
  return new Promise<any>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Guest did not finish within 5 seconds')), 5000);
    const postMessage = (s: string) => {
      const event = JSON.parse(s);
      if (event.method !== 'done' && event.method !== 'error') return;
      clearTimeout(timer);
      resolve(event);
    };
    try {
      vm.runInNewContext(js, { window: { ReactNativeWebView: { postMessage } }, setInterval: () => 0, WebAssembly, atob });
    } catch (error) {
      clearTimeout(timer);
      reject(error);
    }
  });
};
// Exports strip .zip files, so a missing ZIP fixture is built here. A real file still wins.
export const zipped = (level: 0 | 6) =>
  zipSync(
    {
      'manifest.json': strToU8('{"manifest":1,"name":"Fixture","entry":"main.ts"}'),
      'main.ts': strToU8(
        "import { add } from './lib/math';\nimport config from './data/config.json';\nconst wasm: any = await host.wasm('bin/add.wasm');\nreturn wasm.add(add(config.a, config.b), 0);",
      ),
      'lib/math.ts': strToU8('export const add = (a: number, b: number): number => a + b;'),
      'data/config.json': strToU8('{"a":7,"b":8}'),
      'style.css': strToU8('body { margin: 0 }'),
      'bin/add.wasm': new Uint8Array(readFileSync(new URL('../fixtures/add.wasm', import.meta.url))),
    },
    { level },
  );
export const BUILT: Record<string, () => Uint8Array> = {
  'project-stored.zip': () => zipped(0),
  'project-deflated.zip': () => zipped(6),
  'broken.zip': () => zipped(6).slice(0, 40),
};
export const fixture = (name: string) => {
  const url = new URL(`../fixtures/${name}`, import.meta.url);
  return !existsSync(url) && BUILT[name] ? BUILT[name]() : new Uint8Array(readFileSync(url));
};
export const vaultOf = (map = new Map<string, any>()): Vault => ({
  get: async (k) => map.get(k) ?? null,
  set: async (k, v) => void map.set(k, v),
  remove: async (k) => void map.delete(k),
  names: async (app) => map.get(app) ?? [],
  saveNames: async (app, names) => void map.set(app, names),
});
export const reply = (url: string) => ({ status: 200, ok: true, url, headers: new Map(), text: async () => 'Example Domain' });
export const notifierOf = (ids = new Set<string>(), granted = true): Notifier => ({
  permit: async () => granted,
  schedule: async (id) => void ids.add(id),
  cancel: async (id) => void ids.delete(id),
  pending: async () => [...ids],
});
export const runHost = async (app: NonNullable<Check['app']>) => {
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
export const dialogsOf = (): Dialogs => ({
  alert: async () => {},
  confirm: async () => true,
  choose: async (_, options) => options.length - 1,
  prompt: async (_, __, value) => value,
  announce: () => {},
});
export const guest = async (code: string) => {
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
/** Runs mini-app code with working storage; returns the drawn tree and a way to press things. */
export const withStore = async (code: string, store = new Map<string, unknown>(), files: Record<string, string> = {}) => {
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
  const find = (node: any, match: (n: any) => boolean): any => (node == null ? undefined : match(node) ? node : (node.children ?? []).map((c: any) => find(c, match)).find(Boolean));
  return {
    errors,
    logs,
    store,
    node: (match: (n: any) => boolean) => find(sent.at(-1), match),
    // WASM compilation and UI messages can outlast a timer tick on a busy CI runner.
    waitForNode: async (match: (n: any) => boolean) => {
      const deadline = Date.now() + 2000;
      do {
        const found = find(sent.at(-1), match);
        if (found) return found;
        if (errors.length) throw new Error('Guest failed before rendering: ' + errors.join('; '));
        await tick();
      } while (Date.now() < deadline);
      throw new Error('Expected guest UI node did not render within 2 seconds');
    },
    fire: async (id: string, value?: unknown) => {
      window.__ui(id, value);
      await tick();
    },
  };
};
export const example = (slug: string) => readFileSync(new URL(`../../examples/${slug}.json`, import.meta.url), 'utf8');
export const template = (slug: string) => parseImport(`${slug}.json`, example(slug)).code;
export const coded = (c: string) => (e: unknown) => (e as { code?: string }).code === c;
