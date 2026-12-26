export const API_VERSION = 1;
export type MiniApp = { id: string; name: string; code: string; storage: boolean; pinned?: boolean };
export type Request = { id: number; method: 'storage.get' | 'storage.set'; key: string; value?: unknown };
export type Event = Request | { method: 'log'; text: string } | { method: 'done' } | { method: 'error'; text: string };

const MAX = 100_000;

/** Assigned once; data is keyed by it, so renaming or editing never changes it. */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** Appends a copy without its data or storage permission. */
export function copyApp(apps: MiniApp[], id: string, newId: string): MiniApp[] {
  const source = apps.find((a) => a.id === id);
  return source ? [...apps, { ...source, id: newId, name: `${source.name} copy`, storage: false }] : apps;
}

export function visibleApps(apps: MiniApp[], query: string, byName: boolean): MiniApp[] {
  const q = query.trim().toLowerCase();
  const found = apps.filter((a) => a.name.toLowerCase().includes(q));
  if (byName) found.sort((a, b) => a.name.localeCompare(b.name));
  return found.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
}

export const IMPORT_MAX = 100_000;

/** A .js file, or a manifest v1 .json package. Declared permissions are never granted on import. */
export function parseImport(file: string, text: string): { name: string; code: string } {
  if (text.length > IMPORT_MAX) throw new Error('File is too large');
  const [, base = '', ext = ''] = /^(.*)\.(js|json)$/i.exec(file) ?? [];
  if (!ext) throw new Error('Choose a .js or .json file');
  if (ext.toLowerCase() === 'js') return { name: base || 'Untitled', code: text };
  const m = JSON.parse(text);
  if (m?.manifest !== 1 || typeof m.name !== 'string' || !m.name.trim() || typeof m.code !== 'string') {
    throw new Error('Not a manifest v1 package');
  }
  return { name: m.name.trim().slice(0, 80), code: m.code };
}

/** Allows `max` messages per one-second window. */
export function limiter(max = 50) {
  let start = 0, count = 0;
  return (now: number) => {
    if (now - start >= 1000) { start = now; count = 0; }
    return ++count <= max;
  };
}

export const QUOTA = 1_000_000;

/** Guest messages are untrusted: anything off-contract is dropped. */
export function parseEvent(raw: string): Event | null {
  if (raw.length > MAX) return null;
  try {
    const m = JSON.parse(raw);
    if (m?.method === 'done') return { method: 'done' };
    if ((m?.method === 'log' || m?.method === 'error') && typeof m.text === 'string') {
      return { method: m.method, text: m.text.slice(0, 2000) };
    }
    if ((m?.method === 'storage.get' || m?.method === 'storage.set') &&
      Number.isInteger(m.id) && typeof m.key === 'string' && m.key.length <= 200) {
      return { id: m.id, method: m.method, key: m.key, value: m.value };
    }
  } catch {}
  return null;
}

export function guestHtml(code: string): string {
  const source = JSON.stringify(code).replace(/</g, '\\u003c');
  return `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:light dark}body{font:17px -apple-system;margin:16px}button,input{font:inherit;min-height:44px;padding:0 16px}</style>
<body><script>(()=>{
const post = m => window.ReactNativeWebView.postMessage(JSON.stringify(m));
const pending = new Map(); let next = 0;
const call = (method, key, value) => new Promise((ok, no) => {
  pending.set(++next, { ok, no }); post({ id: next, method, key, value });
});
window.__reply = (id, good, v) => { const p = pending.get(id); pending.delete(id); p && (good ? p.ok(v) : p.no(new Error(v))); };
const host = Object.freeze({ version: ${API_VERSION}, storage: Object.freeze({
  get: k => call('storage.get', k), set: (k, v) => call('storage.set', k, v) }) });
const log = (...a) => post({ method: 'log', text: a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') });
const fail = e => post({ method: 'error', text: String(e && e.message || e) });
onerror = m => fail(m); onunhandledrejection = e => fail(e.reason);
try {
  const run = Object.getPrototypeOf(async () => {}).constructor;
  new run('host', 'console', ${source})(host, { log, warn: log, error: log }).then(() => post({ method: 'done' }), fail);
} catch (e) { fail(e); }
})()</script>`;
}
