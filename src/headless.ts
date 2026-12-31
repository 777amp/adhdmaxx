/** Headless engine: turns a script into one program that native JavaScriptCore runs without the app's UI. */
import { compile } from './compile.ts';
import type { MiniApp } from './core';
import { shortcutScripts } from './shortcuts.ts';

/** `native` is { log, fetch, timer, notify, done }, given by plugins/shortcuts/HeadlessScript.swift. */
const PRELUDE = `const text = (v) => { if (typeof v === 'string') return v; try { const j = JSON.stringify(v); return j === undefined ? String(v) : j; } catch (e) { return String(v); } };
const fail = (message, code) => Object.assign(new Error(message), { code });
const log = (...a) => native.log(a.map(text).join(' '));
const console = Object.freeze({ log, info: log, debug: log, warn: log, error: log });
const setTimeout = (fn, ms) => { native.timer(Number(ms) || 0, fn); };
const request = (url, init) => new Promise((resolve, reject) => {
  const o = init || {};
  if (o.redirect !== undefined && o.redirect !== 'follow') return reject(fail("Only redirect 'follow' runs in the background", 'unsupported'));
  if (o.timeout !== undefined) {
    if (typeof o.timeout !== 'number' || !(o.timeout >= 1000 && o.timeout <= 120000)) return reject(fail('Timeout is 1000 to 120000 milliseconds', 'invalid'));
    native.timer(o.timeout, () => reject(fail('Request timed out', 'timeout')));
  }
  native.fetch(JSON.stringify({ url: String(url), method: o.method, headers: o.headers, body: o.body }), (raw) => {
    const r = JSON.parse(raw);
    if (r.error) return reject(fail(r.error, r.code || 'network'));
    resolve(Object.freeze({ ok: r.status >= 200 && r.status < 300, status: r.status, headers: r.headers, text: async () => r.body, json: () => JSON.parse(r.body) }));
  });
});
const api = {
  version: 1,
  // No capability is whole here, so detection reports none rather than a placeholder.
  capabilities: Object.freeze({}),
  files: Object.freeze({}),
  fetch: request,
  run: Object.freeze({ input, saved: undefined, progress: async (v) => { log(v); return null; } }),
  notify: Object.freeze({ schedule: async (name, o) => { native.notify(String(name), String(o && o.title || ''), String(o && o.body || ''), Number(o && o.seconds) || 1); return null; } }),
};
const missing = (path) => new Proxy(function () {}, {
  get: (_, key) => (key === 'then' || typeof key === 'symbol' ? undefined : missing(path + '.' + key)),
  apply: () => Promise.reject(fail(path + ' needs the app open; it does not run in the background', 'unsupported')),
});
const host = new Proxy(api, { get: (t, key) => (key in t || typeof key === 'symbol' ? t[key] : missing('host.' + key)) });
const require = (name) => { throw fail("require('" + name + "') does not run in the background yet", 'unsupported'); };`;

/** An expression that evaluates to function (native, input). */
export function headlessProgram(app: Pick<MiniApp, 'code' | 'files' | 'ts'>): string {
  let body: string;
  try {
    body = compile(app.code, app.files, app.ts).code;
  } catch (e) {
    body = `throw new Error(${JSON.stringify(e instanceof Error ? e.message : String(e))});`;
  }
  return `(function (native, input) {
${PRELUDE}
const module = { exports: {} };
(async function (host, console, module, exports, require, setTimeout) {
${body}
})(api && host, console, module, module.exports, require, setTimeout)
  .then((v) => native.done(v === undefined ? '' : text(v), ''), (e) => native.done('', String(e && e.message || e)));
})`;
}

export const headlessScripts = (apps: readonly MiniApp[]) => {
  const allowed = new Set(shortcutScripts(apps).map((s) => s.id));
  return apps.filter((a) => allowed.has(a.id)).map((a) => ({ id: a.id, program: headlessProgram(a) }));
};
