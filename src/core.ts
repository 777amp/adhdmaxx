import { RICH_CODEC } from './rich-codec.ts';
import { CALL_MAX, IMPORT_MAX, mb } from './limits.ts';
import { ACCENTS } from './workspaces.ts';
import { verify } from './integrity.ts';
import { SDK_MODULES } from './sdk-modules.ts';

export const API_VERSION = 1;
/** A script runs once and returns a result; an app stays open. Both share the runtime. */
export type Kind = 'script' | 'app';
export type MiniApp = {
  /** Unset means app. */
  kind?: Kind;
  id: string;
  name: string;
  code: string;
  storage: boolean;
  secrets?: boolean;
  hosts?: string[];
  clipboard?: boolean;
  photos?: boolean;
  notify?: boolean;
  location?: boolean;
  /** May keep access to folders picked in Files. */
  folders?: boolean;
  /** Bluetooth LE scan and connect. */
  bluetooth?: boolean;
  /** Find devices on the local network. */
  lan?: boolean;
  launcher?: boolean;
  /** May call scripts with host.run.call. */
  scripts?: boolean;
  /** A script the Shortcuts app may run. */
  shortcuts?: boolean;
  /** An adhdmaxx:// link may run it, after the user confirms. */
  links?: boolean;
  needs?: string[];
  pinned?: boolean;
  files?: Record<string, string>;
  /** Listed without code, files or previous code; `loadApp` reads them. */
  light?: boolean;
  folder?: string;
  tags?: string[];
  ts?: boolean;
  version?: string;
  sdk?: number;
  requires?: Record<string, number>;
  packageId?: string;
  disabled?: boolean;
  previous?: Release;
  changelog?: string;
  template?: boolean;
  devMode?: boolean;
  topBar?: boolean;
  icon?: string;
  tint?: import('./workspaces').Accent;
};
/** The parts of a mini-app a package update replaces. */
export type Release = {
  kind?: Kind;
  code: string;
  files?: Record<string, string>;
  ts?: boolean;
  version?: string;
  sdk?: number;
  requires?: Record<string, number>;
  changelog?: string;
  needs?: string[];
};
/** Versioned capability registry: what a guest may call, and whether it needs the Allow storage switch. */
export const CAPABILITIES = {
  storage: { version: 2, permission: 'storage', methods: ['storage.get', 'storage.set', 'storage.remove', 'storage.keys'] },
  fs: { version: 2, permission: 'storage', methods: ['fs.read', 'fs.write', 'fs.append', 'fs.size', 'fs.list', 'fs.remove'] },
  secrets: { version: 2, permission: 'secrets', methods: ['secrets.get', 'secrets.set', 'secrets.remove', 'secrets.list'] },
  net: { version: 3, permission: null, methods: ['net.fetch', 'net.abort', 'net.stream', 'net.socket', 'net.read', 'net.send', 'net.close'] },
  clipboard: { version: 1, permission: 'clipboard', methods: ['clipboard.read', 'clipboard.write'] },
  share: { version: 2, permission: null, methods: ['share.text', 'share.file'] },
  device: { version: 1, permission: null, methods: ['device.info'] },
  haptics: { version: 1, permission: null, methods: ['haptics.play'] },
  photos: { version: 1, permission: 'photos', methods: ['photos.pick', 'photos.take'] },
  notify: { version: 1, permission: 'notify', methods: ['notify.schedule', 'notify.cancel', 'notify.list'] },
  location: { version: 1, permission: 'location', methods: ['location.get'] },
  folders: {
    version: 3,
    permission: 'folders',
    methods: [
      'folders.pick',
      'folders.list',
      'folders.remove',
      'folders.entries',
      'folders.read',
      'folders.write',
      'folders.pickFile',
      'folders.stat',
      'folders.mkdir',
      'folders.move',
      'folders.delete',
      'folders.zip',
      'folders.unzip',
      'folders.job',
      'folders.cancel',
      'folders.readChunk',
      'folders.writeChunk',
      'folders.hash',
      'folders.watch',
      'folders.changes',
      'folders.unwatch',
    ],
  },
  image: { version: 1, permission: null, methods: ['image.inspect', 'image.filters', 'image.process'] },
  pdf: { version: 1, permission: null, methods: ['pdf.inspect', 'pdf.text', 'pdf.render', 'pdf.compose'] },
  quickLook: { version: 1, permission: null, methods: ['quickLook.show'] },
  crypto: { version: 1, permission: null, methods: ['crypto.hash', 'crypto.hmac', 'crypto.encrypt', 'crypto.decrypt', 'crypto.random', 'crypto.derive', 'crypto.job', 'crypto.cancel'] },
  kv: { version: 1, permission: 'storage', methods: ['kv.get', 'kv.set', 'kv.remove', 'kv.keys'] },
  sql: { version: 1, permission: 'storage', methods: ['sql.query', 'sql.batch', 'sql.migrate'] },
  launcher: { version: 1, permission: 'launcher', methods: ['launcher.get', 'launcher.set', 'launcher.app'] },
  events: { version: 1, permission: null, methods: ['events.on', 'events.off'] },
  ui: { version: 7, permission: null, methods: ['ui.render', 'ui.alert', 'ui.confirm', 'ui.choose', 'ui.prompt', 'ui.announce'] },
  permissions: { version: 1, permission: null, methods: ['permissions.list', 'permissions.request'] },
  wasm: { version: 2, permission: null, methods: [] },
  worker: { version: 1, permission: null, methods: [] },
  run: { version: 2, permission: null, methods: ['run.progress', 'run.open', 'run.call', 'run.abort', 'run.save'] },
  job: { version: 1, permission: null, methods: ['job.get', 'job.save', 'job.done', 'job.clear'] },
  activity: { version: 1, permission: null, methods: ['activity.show', 'activity.end'] },
  transfer: { version: 2, permission: null, methods: ['transfer.upload', 'transfer.resume', 'transfer.start', 'transfer.list', 'transfer.read', 'transfer.remove'] },
  bluetooth: {
    version: 1,
    permission: 'bluetooth',
    methods: ['bluetooth.state', 'bluetooth.scan', 'bluetooth.connect', 'bluetooth.read', 'bluetooth.write', 'bluetooth.subscribe', 'bluetooth.changes', 'bluetooth.disconnect'],
  },
  network: { version: 1, permission: null, methods: ['network.status', 'network.discover'] },
  ssh: { version: 2, permission: null, methods: ['ssh.exec', 'ssh.list', 'ssh.read', 'ssh.write', 'ssh.mkdir', 'ssh.rename', 'ssh.remove'] },
  mcp: { version: 1, permission: null, methods: ['mcp.tools', 'mcp.call'] },
  git: {
    version: 1,
    permission: null,
    methods: ['git.repos', 'git.clone', 'git.status', 'git.pull', 'git.commit', 'git.push', 'git.checkout', 'git.log', 'git.list', 'git.read', 'git.write', 'git.remove', 'git.delete'],
  },
} as const;
/** Capabilities whose native module is missing from this build. */
export let interactionUI = true;
export function setInteractionUI(enabled: boolean) {
  interactionUI = enabled;
}
export const unavailable = new Set<keyof typeof CAPABILITIES>();
export type Method = (typeof CAPABILITIES)[keyof typeof CAPABILITIES]['methods'][number];
export const capability = (method: string) => Object.values(CAPABILITIES).find((c) => (c.methods as readonly string[]).includes(method));
/** Why a script may not make this call, or null. */
export const unsupported = (app: Pick<MiniApp, 'kind'>, method: string) =>
  app.kind === 'script' && (method === 'ui.render' || method === 'events.on') ? 'Scripts have no screen or events; set the manifest "type" to "app"' : null;
/** Why a call is refused, or null. Network calls need no permission. */
export function denied(
  app: Pick<MiniApp, 'storage' | 'secrets' | 'hosts' | 'clipboard' | 'photos' | 'notify' | 'location' | 'folders' | 'bluetooth' | 'lan' | 'launcher' | 'scripts'>,
  method: string,
  key = '',
): string | null {
  // A subscription needs the permission of what it listens to.
  const need = method === 'events.on' ? (key === 'location' ? 'location' : key === 'notification' ? 'notify' : null) : capability(method)?.permission;
  if ((need === 'storage' || method === 'share.file' || method === 'transfer.upload') && !app.storage) return 'Storage permission not granted';
  if (need === 'secrets' && !app.secrets) return 'Secrets permission not granted';
  if (need === 'clipboard' && !app.clipboard) return 'Clipboard permission not granted';
  if (need === 'photos' && !app.photos) return 'Photos permission not granted';
  if (need === 'notify' && !app.notify) return 'Notifications permission not granted';
  if (need === 'location' && !app.location) return 'Location permission not granted';
  if (need === 'folders' && !app.folders) return 'Folders permission not granted';
  if (need === 'bluetooth' && !app.bluetooth) return 'Bluetooth permission not granted';
  if (method === 'network.discover' && !app.lan) return 'Local network permission not granted';
  if (need === 'launcher' && !app.launcher) return 'Launcher permission not granted';
  if (method === 'run.call' && !app.scripts) return 'Run scripts permission not granted';
  return null;
}
export type Request = { id: number; method: Method; key: string; value?: unknown };
export type Level = 'log' | 'warn' | 'error';
export type Event =
  | Request
  | { method: 'log'; level: Level; text: string }
  | { method: 'ping' }
  | { method: 'done'; result?: string; json?: string }
  | { method: 'error'; text: string; name?: string; line?: number; file?: string; code?: string; trace?: string[] };

const MAX = 100_000;
const UI_MAX = 3_000_000;
/** Calls that carry an app's data may be far larger than other messages. */
const DATA_METHOD = /^(done$|run\.save$|net\.(fetch|stream|socket|send)$|(storage|fs|kv|sql|folders|crypto|clipboard|share|transfer|ssh|git|mcp)\.)/;
const DATA_MAX = CALL_MAX + 1000;

/** Assigned once; data is keyed by it, so renaming or editing never changes it. */
// A burst of imports can share a clock tick, even with identical random prefixes.
let sequence = 0;
export function newId() {
  // These are local storage keys, never credentials. Prefer Web Crypto when the
  // host exposes it; older hosts must still be able to install apps without a native rebuild.
  const crypto = globalThis.crypto;
  const random = typeof crypto?.getRandomValues === 'function'
    ? Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(16).padStart(8, '0')).join('')
    : Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${random}-${(sequence++).toString(36)}`;
}

/** Changes only the given fields of one app. */
export const patchApp = (apps: MiniApp[], id: string, patch: Partial<MiniApp>): MiniApp[] => apps.map((a) => (a.id === id ? { ...a, ...patch } : a));

/** Appends a copy without its data or storage permission. */
export function copyApp(apps: MiniApp[], id: string, newId: string): MiniApp[] {
  const found = apps.find((a) => a.id === id);
  if (!found) return apps;
  const { packageId, previous, disabled, template, ...source } = found;
  return [
    ...apps,
    {
      ...source,
      id: newId,
      name: `${source.name} copy`,
      storage: false,
      secrets: false,
      hosts: [],
      clipboard: false,
      photos: false,
      notify: false,
      location: false,
      folders: false,
      bluetooth: false,
      lan: false,
      launcher: false,
      scripts: false,
      shortcuts: false,
      links: false,
    },
  ];
}

/** A new mini-app from one marked as a template: its code and files, no data or permissions. */
export const fromTemplate = (apps: MiniApp[], id: string, next: string): MiniApp[] =>
  copyApp(apps, id, next).map((a) => (a.id === next ? { ...a, name: a.name.replace(/ copy$/, ''), pinned: false } : a));

export function visibleApps(apps: MiniApp[], query: string, byName: boolean, group = ''): MiniApp[] {
  const q = query.trim().toLowerCase();
  const found = apps.filter(
    (a) => [a.name, a.folder ?? '', ...(a.tags ?? [])].some((s) => s.toLowerCase().includes(q)) && (!group || a.folder === group || (group.startsWith('#') && !!a.tags?.includes(group.slice(1)))),
  );
  if (byName) found.sort((a, b) => a.name.localeCompare(b.name));
  return found.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
}

/** Folder names, then #tags. */
export const groups = (apps: MiniApp[]) => [...new Set([...apps.flatMap((a) => (a.folder ? [a.folder] : [])), ...apps.flatMap((a) => (a.tags ?? []).map((t) => `#${t}`))])];

export { IMPORT_MAX };

/** I-03: the manifest's own version, and the oldest host API it runs on. */
export function packageMeta(m: { version?: unknown; sdk?: unknown; id?: unknown; icon?: unknown; color?: unknown; changelog?: unknown; needs?: unknown; requires?: unknown; type?: unknown }): {
  kind?: Kind;
  requires?: Record<string, number>;
  needs?: string[];
  changelog?: string;
  version?: string;
  sdk?: number;
  packageId?: string;
  icon?: string;
  tint?: import('./workspaces').Accent;
} {
  // What the author says the app needs. Granted only if allowed at install.
  const needs = Array.isArray(m.needs)
    ? m.needs
        .filter((n): n is string => typeof n === 'string' && /^(storage|secrets|clipboard|photos|notify|location|folders|bluetooth|lan|launcher|scripts|net:[a-z0-9.-]{1,80})$/.test(n))
        .slice(0, 20)
    : [];
  const look = {
    ...(needs.length && { needs }),
    // Release notes are optional text; anything else is ignored so older packages still install.
    ...(typeof m.changelog === 'string' && m.changelog.trim() && { changelog: m.changelog.trim().slice(0, 2000) }),
    ...(typeof m.icon === 'string' && m.icon && (m.icon.length <= 40 || m.icon.startsWith('data:image/')) && { icon: m.icon }),
    ...(typeof m.color === 'string' && Object.hasOwn(ACCENTS, m.color) && { tint: m.color as import('./workspaces').Accent }),
  };
  const { version, sdk, id } = m;
  if (id !== undefined && (typeof id !== 'string' || !/^[\w.-]{1,64}$/.test(id))) throw new Error('manifest "id" may use up to 64 letters, digits, _ . -');
  if (version !== undefined && (typeof version !== 'string' || !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version))) throw new Error('manifest "version" must look like 1.0.0');
  if (sdk !== undefined && (!Number.isInteger(sdk) || (sdk as number) < 1)) throw new Error('manifest "sdk" must be a whole number, 1 or higher');
  if ((sdk as number) > API_VERSION) throw new Error(`Needs host API ${sdk}; this ADHDMaxx has ${API_VERSION}. Update ADHDMaxx.`);
  const { type } = m;
  if (type !== undefined && type !== 'script' && type !== 'app') throw new Error('manifest "type" must be "script" or "app"');
  const { requires } = m;
  if (requires !== undefined) {
    if (!requires || typeof requires !== 'object' || Array.isArray(requires)) throw new Error('manifest "requires" must look like {"ui": 4}');
    for (const [name, least] of Object.entries(requires)) {
      const known = Object.hasOwn(CAPABILITIES, name) && !unavailable.has(name as keyof typeof CAPABILITIES);
      const has = !known ? 0 : name === 'ui' && !interactionUI ? 6 : CAPABILITIES[name as keyof typeof CAPABILITIES].version;
      if (!Number.isInteger(least) || (least as number) < 1) throw new Error('manifest "requires" versions must be whole numbers, 1 or higher');
      if ((least as number) > has) throw new Error(`Needs ${name} ${least}; this ADHDMaxx has ${has || 'none'}. Update ADHDMaxx.`);
    }
  }
  return {
    ...look,
    ...(type === 'script' && { kind: 'script' as const }),
    ...(requires !== undefined && { requires: requires as Record<string, number> }),
    ...(version !== undefined && { version: version as string }),
    ...(sdk !== undefined && { sdk: sdk as number }),
    ...(id !== undefined && { packageId: id as string }),
  };
}

/** A .js file, or a manifest v1 .json package. Declared permissions need the user’s Allow. */
export function parseImport(
  file: string,
  text: string,
): { name: string; code: string; ts?: boolean; version?: string; sdk?: number; packageId?: string; changelog?: string; needs?: string[]; requires?: Record<string, number>; kind?: Kind } {
  if (text.length > IMPORT_MAX) throw new Error('File is too large');
  const [, base = '', ext = ''] = /^(.*)\.(js|ts|json)$/i.exec(file) ?? [];
  if (!ext) throw new Error('Choose a .js, .ts, .json or .zip file. For .wasm or .glb, open a mini-app and use Add file.');
  if (ext.toLowerCase() === 'js') return { name: base || 'Untitled', code: text };
  if (ext.toLowerCase() === 'ts') return { name: base || 'Untitled', code: text, ts: true };
  const m = JSON.parse(text);
  if (m?.manifest !== 1 || typeof m.name !== 'string' || !m.name.trim() || typeof m.code !== 'string') {
    throw new Error('Not a manifest v1 package');
  }
  verify(m.integrity, { 'main.js': new TextEncoder().encode(m.code) });
  return { name: m.name.trim().slice(0, 80), code: m.code, ...packageMeta(m) };
}

/** Allows `max` messages per one-second window. */
export function limiter(max = 50) {
  let start = 0,
    count = 0;
  return (now: number) => {
    if (now - start >= 1000) {
      start = now;
      count = 0;
    }
    return ++count <= max;
  };
}

export const QUOTA = 1_000_000;

/** Guest messages are untrusted: anything off-contract is dropped. */
export function parseEvent(raw: string): Event | null {
  if (raw.length > Math.max(UI_MAX, DATA_MAX)) return null;
  try {
    const m = JSON.parse(raw);
    const most = m?.method === 'ui.render' ? UI_MAX : DATA_METHOD.test(String(m?.method)) ? DATA_MAX : MAX;
    if (raw.length > most) return null;
    if (m?.method === 'ping') return { method: 'ping' };
    if (m?.method === 'done') {
      const result = typeof m.result === 'string' ? m.result.slice(0, 2000) : undefined;
      return { method: 'done', result, ...(typeof m.json === 'string' && { json: m.json }) };
    }
    if (m?.method === 'log' && typeof m.text === 'string') {
      return { method: 'log', level: m.level === 'warn' || m.level === 'error' ? m.level : 'log', text: m.text.slice(0, 2000) };
    }
    if (m?.method === 'error' && typeof m.text === 'string') {
      const str = (v: unknown) => (typeof v === 'string' && v ? v.slice(0, 200) : undefined);
      const trace = Array.isArray(m.trace) ? m.trace.slice(0, 8).flatMap((t: unknown) => str(t) ?? []) : [];
      return {
        method: 'error',
        text: m.text.slice(0, 2000),
        name: str(m.name),
        file: str(m.file),
        line: Number.isInteger(m.line) && m.line > 0 ? m.line : undefined,
        ...(str(m.code) && { code: str(m.code) }),
        ...(trace.length && { trace }),
      };
    }
    if (typeof m?.method === 'string' && capability(m.method) && Number.isInteger(m.id) && typeof m.key === 'string' && m.key.length <= (/^net\.(fetch|stream|socket)$/.test(m.method) ? 2000 : 200)) {
      return { id: m.id, method: m.method, key: m.key, value: m.value };
    }
  } catch {}
  return null;
}

/**
 * Keeps the host bridge out of child frames. Runs in the page, and as a user script in every child
 * frame. Not a hard boundary: a frame still loading `srcdoc` runs without it (seen on a device).
 */
export const LOCKDOWN = `if (window.top !== window.self) try { delete window.ReactNativeWebView; } catch {}
for (const name of ['HTMLIFrameElement', 'HTMLFrameElement', 'HTMLObjectElement']) {
  for (const key of ['contentWindow', 'contentDocument']) {
    try { Object.defineProperty(window[name].prototype, key, { get: () => null }); } catch {}
  }
}
true;`;

/** iOS system colors and safe-area insets for guest pages. Pages may override any of it. */
const PAGE_CSS = `:root{color-scheme:light dark;--host-bg:#fff;--host-fill:#f2f2f7;--host-text:#000;--host-dim:#6c6c70;--host-line:#c6c6c8;--host-tint:#007aff;--host-danger:#ff3b30;--host-warn:#ff9500;--host-safe-top:env(safe-area-inset-top,0px);--host-safe-bottom:env(safe-area-inset-bottom,0px)}
@media (prefers-color-scheme:dark){:root{--host-bg:#262624;--host-fill:#30302e;--host-text:#faf9f5;--host-dim:#b0aea5;--host-line:#41413d;--host-tint:#e08266;--host-danger:#ffb4ab;--host-warn:#e5b567}}
*,*::before,*::after{box-sizing:border-box}
html{background:var(--host-bg);-webkit-text-size-adjust:100%;touch-action:manipulation}
body{font:-apple-system-body;font-family:-apple-system;color:var(--host-text);margin:16px;padding:0 env(safe-area-inset-right,0px) var(--host-safe-bottom) env(safe-area-inset-left,0px);overflow-wrap:break-word}
img,video,canvas,svg{max-width:100%}pre{overflow-x:auto}a{color:var(--host-tint)}input,select,textarea{accent-color:var(--host-tint)}
button,input,select,textarea{font:inherit;max-width:100%;min-height:44px;padding:0 16px}`;

const SAVED = '/*saved*/';
const savedLiteral = (value: unknown) => JSON.stringify(value ?? null).replace(/</g, '\\u003c');
/** The same page with newer saved state, for a restart. The marker precedes all guest source. */
export const withSaved = (html: string, value: unknown) => html.replace(/\/\*saved\*\/.*;\n/, () => `${SAVED}${savedLiteral(value)};\n`);

export function guestHtml(
  code: string,
  files: Record<string, string> = {},
  packages: import('./npm').Packages = { mods: {}, alias: {} },
  input: unknown = null,
  options: { report?: boolean; saved?: unknown } = {},
): string {
  const given = JSON.stringify(input ?? null).replace(/</g, '\\u003c');
  const saved = savedLiteral(options.saved);
  const npm = JSON.stringify(packages).replace(/</g, '\\u003c');
  const assets = JSON.stringify(files).replace(/</g, '\\u003c');
  const source = JSON.stringify(code).replace(/</g, '\\u003c');
  return `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' http: https:; worker-src blob:; style-src 'unsafe-inline' http: https:; img-src data: blob: http: https:; font-src data: http: https:; media-src data: blob: http: https:; connect-src data: blob: http: https: ws: wss:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>${PAGE_CSS}</style>
<body><script>(()=>{
${LOCKDOWN}
const saved = ${SAVED}${saved};
const post = m => window.ReactNativeWebView.postMessage(JSON.stringify(m));
const pending = new Map(); let next = 0;
const bad = (code, message) => Object.assign(new Error(message), { code });
const call = (method, key, value) => new Promise((ok, no) => {
  const id = ++next;
  // The host drops off-contract messages without a reply, so refuse them here.
  if (typeof key !== 'string') return no(bad('invalid', 'Key or name must be text'));
  if (key.length > (/^net[.](fetch|stream|socket)$/.test(method) ? 2000 : 200)) return no(bad('limit', 'Key, name or URL is too long'));
  const data = /${DATA_METHOD.source}/.test(method);
  if (method !== 'ui.render' && JSON.stringify({ id, method, key, value }).length > (data ? ${DATA_MAX} : ${MAX})) return no(bad('limit', 'Message is too large (limit ' + (data ? '${mb(CALL_MAX)}' : '100 KB') + ')'));
  pending.set(id, { ok, no });
  try { post({ id, method, key, value }); } catch(e) { pending.delete(id); throw e; }
});
window.__reply = (id, good, v, code) => { const p = pending.get(id); pending.delete(id); p && (good ? p.ok(v) : p.no(Object.assign(new Error(v), { host: true, code: code || 'failed' }))); };
const files = ${assets};
for (const p of Object.keys(files)) if (/\\.(wasm|glb)$/i.test(p)) {
  const decoded = atob(files[p]);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
  files[p] = bytes;
}
// three's GLTFLoader fetches textures for createImageBitmap, and fetch is off. Without it, it uses <img>.
if (Object.keys(files).some(p => /\\.glb$/i.test(p))) window.createImageBitmap = undefined;
Object.freeze(files);
const resolve = (from, request) => {
  const parts = from.split('/').slice(0, -1);
  for (const s of String(request).split('/')) s === '..' ? parts.pop() : s && s !== '.' && parts.push(s);
  return parts.join('/');
};
// The file an HTML tag points at. Only packaged files.
const asset = (page, url) => {
  const path = /^[a-z][a-z0-9+.-]*:|^\\/\\//i.test(url) ? '' : resolve(page, url.split(/[?#]/)[0]);
  if (!Object.hasOwn(files, path) || typeof files[path] !== 'string') throw new Error(page + ': File not found: ' + url);
  return path;
};
const scripts = [], broken = [];
for (const path of Object.keys(files).sort()) {
  if (/\\.css$/i.test(path)) document.head.appendChild(document.createElement('style')).textContent = files[path];
  if (!/\\.html$/i.test(path)) continue;
  const page = document.createElement('template');
  page.innerHTML = files[path];
  for (const el of page.content.querySelectorAll('link[rel~="stylesheet" i], script')) {
    try {
      if (el.localName === 'link') {
        const style = document.createElement('style');
        style.textContent = files[asset(path, el.getAttribute('href') || '')];
        el.replaceWith(style);
        continue;
      }
      const type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'module') throw new Error(path + ': Module scripts are not supported; use require()');
      if (type && type !== 'text/javascript') continue;
      const src = el.getAttribute('src');
      const from = src === null ? path : asset(path, src);
      scripts.push({ path: from, code: src === null ? el.textContent : files[from] });
      el.remove();
    } catch (e) { el.remove(); broken.push(e); }
  }
  document.body.appendChild(page.content);
}
const wasm = async (name, imports) => {
  const path = resolve('', name);
  if (!(files[path] instanceof Uint8Array)) throw bad('invalid', 'No .wasm file: ' + name);
  try { return (await WebAssembly.instantiate(files[path], imports)).instance.exports; }
  catch (e) { if (e && typeof e === 'object') e.message = path + ': ' + e.message; throw e; }
};
// A worker gets no host and inherits the page's CSP. It ends with the page.
const worker = name => {
  const path = resolve('', String(name));
  if (!Object.hasOwn(files, path) || typeof files[path] !== 'string') throw bad('invalid', 'No script file: ' + name);
  const url = URL.createObjectURL(new Blob([files[path]], { type: 'text/javascript' }));
  try { return new Worker(url); } finally { URL.revokeObjectURL(url); }
};
const listeners = new Map();
window.__emit = (name, data) => { for (const fn of [...(listeners.get(name) || [])]) {
  try { Promise.resolve(fn(data)).catch(fail); } catch (e) { fail(e); }
} };
const on = async (name, fn) => {
  if (typeof fn !== 'function') throw bad('invalid', 'host.on needs a function');
  name = String(name);
  const set = listeners.get(name) || new Set();
  listeners.set(name, set);
  const entry = data => fn(data);
  set.add(entry);
  const remove = () => {
    if (!set.delete(entry) || set.size || listeners.get(name) !== set) return false;
    return listeners.delete(name);
  };
  try { await call('events.on', name); } catch (e) { remove(); throw e; }
  return async () => { if (remove()) await call('events.off', name); };
};
// UI handlers stay here; the native side only sends back an id.
// Typing can outrun redraws, so the last few renders' ids keep working.
let tables = [], serial = 0;
const wire = (node, table, depth) => {
  if (typeof node === 'function') { const id = 'h' + ++serial; table.set(id, node); return id; }
  if (depth > 40) throw bad('limit', 'UI tree is too deep');
  if (Array.isArray(node)) return node.map(n => wire(n, table, depth + 1));
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, wire(v, table, depth + 1)]));
};
const render = async root => {
  const table = new Map(), wired = wire(root, table, 0);
  tables = [table, ...tables].slice(0, 8);
  try {
    // The host drops larger messages without a reply, which would hang the call.
    if (JSON.stringify(wired).length > 2900000) throw bad('limit', 'UI tree is too large (limit 2.9 MB). Use smaller images.');
    return await call('ui.render', '', { version: 1, root: wired });
  }
  catch (e) { tables = tables.filter(t => t !== table); throw e; }
};
window.__ui = (id, value) => {
  const fn = tables.find(t => t.has(id))?.get(id);
  if (fn) try { Promise.resolve(fn(value)).catch(fail); } catch (e) { fail(e); }
};
const mount = async (initial, view) => {
  if (typeof view !== 'function') throw bad('invalid', 'host.ui.mount needs a view function');
  const state = Object.assign({}, initial);
  let queued;
  // Several set() calls in one turn draw once.
  const set = patch => {
    Object.assign(state, typeof patch === 'function' ? patch(state) : patch);
    return queued ||= Promise.resolve().then(() => { queued = undefined; return render(view(state, set)); });
  };
  await set();
  return { state, set };
};
// Coalesced, so a tight loop cannot trip the message limit.
let step, stepping;
const progress = (value, label) => {
  step = { value, label };
  return stepping ||= new Promise(ok => setTimeout(ok, 100)).then(() => { stepping = undefined; return call('run.progress', '', step); });
};
const small = (method, key, v) => JSON.stringify(v).length > 90000 ? Promise.reject(bad('limit', 'Image is too large (limit 90 KB)')) : call(method, key, v);
const request = (url, init) => {
  const { signal, ...options } = init || {};
  if (signal && signal.aborted) return Promise.reject(bad('cancelled', 'Request cancelled'));
  const id = String(next + 1);
  const job = call('net.fetch', String(url), init && options);
  const abort = () => call('net.abort', id).catch(() => {});
  if (signal) signal.addEventListener('abort', abort, { once: true });
  return job.then(r => ({ ...r, json: () => JSON.parse(r.text) }))
    .finally(() => signal && signal.removeEventListener('abort', abort));
};
// Opening can be cancelled by signal; so can an open stream, by the same id.
const opened = (method, url, init) => {
  const { signal, ...options } = init || {};
  if (signal && signal.aborted) return Promise.reject(bad('cancelled', 'Request cancelled'));
  const id = String(next + 1);
  const job = call(method, String(url), options);
  const abort = () => call('net.abort', id).catch(() => {});
  const detach = () => signal && signal.removeEventListener('abort', abort);
  if (signal) signal.addEventListener('abort', abort, { once: true });
  return job.then(r => {
    const { id: handle, ...head } = r || {};
    const key = String(handle);
    const close = () => { detach(); return call('net.close', key); };
    const aborted = () => signal && signal.aborted;
    const cut = () => bad('cancelled', 'Request cancelled');
    const read = o => aborted() ? Promise.reject(cut()) : call('net.read', key, o).then(parts => {
      if (parts == null) {
        if (aborted()) throw cut();
        detach();
      }
      return parts;
    }, e => {
      if (e.code !== 'timeout' && e.code !== 'invalid') detach();
      throw e;
    });
    return Object.freeze(method === 'net.stream'
      ? { ...head, read: o => read(o).then(parts => parts && parts.join('')), cancel: close }
      : { send: text => call('net.send', key, text), receive: read, close });
  }, e => { detach(); throw e; });
};
const stream = (url, init) => opened('net.stream', url, init);
const socket = (url, init) => opened('net.socket', url, init);
const invoke = (name, options) => {
  const { signal, input, timeout } = options || {};
  if (signal && signal.aborted) return Promise.reject(bad('cancelled', 'Call cancelled'));
  const id = String(next + 1);
  const job = call('run.call', String(name), { input, timeout });
  const abort = () => call('run.abort', id).catch(() => {});
  if (signal) signal.addEventListener('abort', abort, { once: true });
  return job.finally(() => signal && signal.removeEventListener('abort', abort));
};
${RICH_CODEC}
const paper = (method, payload, options) => {
  const {signal,password, ...rest} = options || {};
  if(signal && signal.aborted) return Promise.reject(bad('cancelled','Document operation cancelled'));
  const id=String(next+1);
  const result=call(method,'',{...rest,...payload,passwords:password===undefined?rest.passwords:[password]});
  const abort=()=>call('net.abort',id).catch(()=>{});
  if(signal)signal.addEventListener('abort',abort,{once:true});
  return result.finally(()=>{if(signal)signal.removeEventListener('abort',abort)});
};
const compose=(files,pages,to,options)=>paper('pdf.compose',{files,pages,to},options);
const list=(value,name)=>{if(!Array.isArray(value))throw bad('invalid',name+' must be a list');return value;};
const partial=(e,done)=>{if(e&&typeof e==='object')e.completed=done;return e;};
const sheets=(pages,name)=>list(pages,name).map(page=>({page}));
const processImage=(input,to,opts)=>paper('image.process',{input,to},opts);
const imageBatch=async(items,options={})=>{
  if(!Array.isArray(items)||items.length>100)throw bad('limit','Use up to 100 images per batch');
  const results=[];
  try{
    for(const item of items){
      const {input,to,...opts}=item;
      const result=await processImage(input,to,{...opts,signal:options.signal});
      results.push(result);
      if(options.onProgress)await options.onProgress({completed:results.length,total:items.length,result});
    }
  }catch(e){throw partial(e,results);}
  return results;
};
const host = Object.freeze({ version: ${API_VERSION}, files, wasm, worker,
  job: Object.freeze({ get: () => call('job.get', ''), save: v => call('job.save', '', v), done: r => call('job.done', '', r), clear: () => call('job.clear', '') }),
  activity: Object.freeze({ show: o => call('activity.show', '', o), end: () => call('activity.end', '') }),
  transfer: Object.freeze({ start: u => call('transfer.start', '', String(u)), list: () => call('transfer.list', ''),
    read: id => call('transfer.read', String(id)), remove: id => call('transfer.remove', String(id)), resume: id => call('transfer.resume', String(id)),
    upload: (u, p, o) => call('transfer.upload', String(p), { url: String(u), method: o && o.method }) }),
  bluetooth: Object.freeze({ state: () => call('bluetooth.state', ''), scan: o => call('bluetooth.scan', '', o),
    connect: id => call('bluetooth.connect', String(id)), disconnect: id => call('bluetooth.disconnect', String(id)),
    read: (id, service, characteristic) => call('bluetooth.read', String(id), { service, characteristic }),
    write: (id, service, characteristic, data, o) => call('bluetooth.write', String(id), { service, characteristic, data, response: o && o.response }),
    subscribe: (id, service, characteristic) => call('bluetooth.subscribe', String(id), { service, characteristic }),
    changes: (id, service, characteristic) => call('bluetooth.changes', String(id), { service, characteristic }) }),
  mcp: Object.freeze({ tools: o => call('mcp.tools', '', o), call: o => call('mcp.call', '', o) }),
  git: Object.freeze({ repos: o => call('git.repos', '', o), clone: o => call('git.clone', '', o), status: o => call('git.status', '', o), pull: o => call('git.pull', '', o), commit: o => call('git.commit', '', o), push: o => call('git.push', '', o), checkout: o => call('git.checkout', '', o), log: o => call('git.log', '', o), list: o => call('git.list', '', o), read: o => call('git.read', '', o), write: o => call('git.write', '', o), remove: o => call('git.remove', '', o), delete: o => call('git.delete', '', o) }),
  ssh: Object.freeze({ exec: o => call('ssh.exec', '', o), list: o => call('ssh.list', '', o), read: o => call('ssh.read', '', o), write: o => call('ssh.write', '', o), mkdir: o => call('ssh.mkdir', '', o), rename: o => call('ssh.rename', '', o), remove: o => call('ssh.remove', '', o) }),
  network: Object.freeze({ status: () => call('network.status', ''), discover: (type, o) => call('network.discover', String(type), o) }),
  capabilities: Object.freeze(${JSON.stringify(Object.fromEntries(Object.entries(CAPABILITIES).flatMap(([n, c]) => (unavailable.has(n as keyof typeof CAPABILITIES) ? [] : [[n, n === 'ui' && !interactionUI ? 6 : c.version]]))))}),
  storage: Object.freeze({ get: k => call('storage.get', k), set: (k, v) => call('storage.set', k, v),
    remove: k => call('storage.remove', k), keys: () => call('storage.keys', '') }),
  fs: Object.freeze({ read: (p, range) => call('fs.read', p, range), write: (p, t) => call('fs.write', p, t),
    append: (p, t) => call('fs.append', p, t), size: p => call('fs.size', p),
    list: () => call('fs.list', ''), remove: p => call('fs.remove', p) }),
  secrets: Object.freeze({ get: n => call('secrets.get', n), set: (n, v) => call('secrets.set', n, v), remove: n => call('secrets.remove', n), list: () => call('secrets.list', '') }),
  fetch: request, stream, socket,
  clipboard: Object.freeze({ read: () => call('clipboard.read', ''), write: t => call('clipboard.write', '', t) }),
  share: t => t && typeof t === 'object' ? call('share.file', String(t.file)) : call('share.text', '', t), device: () => call('device.info', ''), haptics: type => call('haptics.play', String(type)),
  photos: Object.freeze({ pick: () => call('photos.pick', ''), take: () => call('photos.take', '') }),
  notify: Object.freeze({ schedule: (n, o) => call('notify.schedule', String(n), o), cancel: n => call('notify.cancel', String(n)), list: () => call('notify.list', '') }),
  location: () => call('location.get', ''), on,
  folders: Object.freeze({ pick: () => call('folders.pick', ''), list: () => call('folders.list', ''), remove: id => call('folders.remove', String(id)),
    entries: (id, path) => call('folders.entries', String(id), path), read: (id, path) => call('folders.read', String(id), path),
    write: (id, path, text, options) => call('folders.write', String(id), { path, text, ifVersion: options && options.ifVersion }),
    pickFile: () => call('folders.pickFile', ''), stat: (id, path) => call('folders.stat', String(id), path),
    mkdir: (id, path) => call('folders.mkdir', String(id), path), move: (id, path, to) => call('folders.move', String(id), { path, to }),
    delete: (id, path, options) => call('folders.delete', String(id), { path, recursive: !!(options && options.recursive) }),
    zip: (id, path, to) => call('folders.zip', String(id), { path, to }), unzip: (id, path, to) => call('folders.unzip', String(id), { path, to }),
    job: j => call('folders.job', String(j)), cancel: j => call('folders.cancel', String(j)),
    readChunk: (id, path, o) => call('folders.readChunk', String(id), { path, offset: o && o.offset, length: o && o.length }),
    writeChunk: (id, path, data, o) => call('folders.writeChunk', String(id), { path, data, offset: o && o.offset }),
    hash: (id, path) => call('folders.hash', String(id), path), watch: (id, path) => call('folders.watch', String(id), path),
    changes: w => call('folders.changes', String(w)), unwatch: w => call('folders.unwatch', String(w)) }),
  launcher: Object.freeze({ get: () => call('launcher.get', ''), set: patch => small('launcher.set', '', patch), app: (name, patch) => small('launcher.app', String(name), patch) }),
  image:Object.freeze({
    inspect:(input,options)=>paper('image.inspect',{input},options),
    filters:()=>call('image.filters','',{}),
    process:processImage,
    batch:imageBatch
  }),
  pdf:Object.freeze({
    inspect:(file,o)=>paper('pdf.inspect',{files:[file]},o),
    text:(file,o)=>paper('pdf.text',{files:[file]},o),
    render:(file,page,to,o)=>paper('pdf.render',{files:[file],page,to},o),
    compose,
    create:async(pages,to,o)=>compose([],list(pages,'pages').map(text=>({text})),to,o),
    merge:(files,to,o)=>compose(files,undefined,to,o),
    extract:async(file,pages,to,o)=>compose([file],sheets(pages,'pages'),to,o),
    split:async(file,parts,o)=>{const todo=list(parts,'parts').map(part=>({pages:sheets(part&&part.pages,'part.pages'),to:part.to})); const out=[]; try{for(const part of todo)out.push(await compose([file],part.pages,part.to,o));}catch(e){throw partial(e,out);}return out;}
  }),
  quickLook:Object.freeze({show:(files,o)=>paper('quickLook.show',{files},o)}),
  crypto: Object.freeze({ hash: (data, algorithm) => call('crypto.hash', '', { data, algorithm }),
    hmac: (key, data, algorithm) => call('crypto.hmac', '', { key, data, algorithm }),
    encrypt: (key, data) => call('crypto.encrypt', '', { key, data }), decrypt: (key, data) => call('crypto.decrypt', '', { key, data }),
    random: length => call('crypto.random', '', { length }),
    derive: (password, salt, o) => call('crypto.derive', '', { password, salt, iterations: o && o.iterations, length: o && o.length }),
    job: j => call('crypto.job', String(j)), cancel: j => call('crypto.cancel', String(j)) }),
  kv: Object.freeze({ get: k => call('kv.get', k), set: (k, v) => call('kv.set', k, v), remove: k => call('kv.remove', k), keys: () => call('kv.keys', '') }),
  sql: Object.freeze({ query: (sql, params) => call('sql.query', '', { sql, params }), batch: statements => call('sql.batch', '', statements),
    migrate: steps => call('sql.migrate', '', steps) }),
  permissions: Object.freeze({ list: () => call('permissions.list', ''), request: name => call('permissions.request', String(name)) }),
  run: Object.freeze({ input: ${given}, saved, progress, open: (name, input) => call('run.open', String(name), input),
    call: invoke, save: value => call('run.save', '', value) }),
  ui: Object.freeze({ render, mount, importRich, exportRich,
    alert: (message, o) => call('ui.alert', '', { ...o, message }), confirm: (message, o) => call('ui.confirm', '', { ...o, message }),
    choose: (title, options) => call('ui.choose', '', { title, options }), prompt: (title, o) => call('ui.prompt', '', { ...o, title }),
    announce: text => call('ui.announce', '', { text }) }) });
const say = level => (...a) => post({ method: 'log', level, text: a.map(x => text(x).slice(0, 2000)).join(' ').slice(0, 2000) });
const run = Object.getPrototypeOf(async () => {}).constructor;
const at = e => e && !e.host && !e.sourceURL ? e.line || Number(/, <anonymous>:(\\d+):\\d+\\)/.exec(String(e.stack))?.[1]) || 0 : 0;
let base = -1;
const fail = e => {
  const file = e && e.file;
  // In a required file or page script, WebKit's line is relative to that file. Script lines need no offset.
  const own = file && e.sourceURL === file && Object.hasOwn(files, file) ? e.line - (scripts.some(s => s.path === file) ? 0 : base) : 0;
  const line = base < 0 ? 0 : file ? own : at(e) - base;
  const last = file ? (own ? String(files[file]).split('\\n').length : 0) : ${code.split('\n').length};
  // Frames in packaged files only: the rest is the host's own wrapper.
  const trace = [];
  for (const [, path, n] of String(e && e.stack || '').matchAll(/(?:@|\\(|at )([\\w ./-]+):(\\d+):\\d+/g)) {
    const at = Number(n) - (scripts.some(s => s.path === path) ? 0 : base);
    if (trace.length < 8 && Object.hasOwn(files, path) && at > 0) trace.push(path + ':' + at);
  }
  post({ method: 'error', name: e && e.name, code: e && e.code, trace, file, text: String(e && e.message || e).slice(0, 4000), line: line > 0 && line <= last ? line : undefined });
};
onerror = (m, u, l, c, e) => fail(e || m); onunhandledrejection = e => fail(e.reason);
// JSON alone would print errors, maps and sets as {} and drop undefined.
const plain = (k, v) => v instanceof Error ? v.name + ': ' + v.message : v instanceof Map || v instanceof Set ? [...v]
  : typeof v === 'bigint' ? String(v) : typeof v === 'function' ? '[function ' + (v.name || 'anonymous') + ']' : v;
const text = v => { try { return typeof v === 'string' ? v : JSON.stringify(plain('', v), plain) ?? String(v); } catch { return String(v); } };
const done = v => {
  const message = { method: 'done', result: v === undefined ? undefined : String(text(v)).slice(0, 2000) };
${
  options.report
    ? `  // A caller gets the value itself, not its console text.
  if (v !== undefined) {
    try { message.json = JSON.stringify(v); } catch (e) { return fail(e); }
    if (message.json && JSON.stringify(message).length > ${CALL_MAX}) return fail(bad('limit', 'Result is too large (limit ${mb(CALL_MAX)})'));
  }
`
    : ''
}  post(message);
};
const cache = new Map();
const sdk = ${JSON.stringify(SDK_MODULES).replace(/</g, '\\u003c')};
const npm = ${npm};
const load = (from, request) => {
  const url = Object.hasOwn(npm.alias, request) ? npm.alias[request] : request;
  if (Object.hasOwn(npm.mods, url)) {
    if (!cache.has(url)) {
      const built = { exports: {} };
      cache.set(url, built);
      try { new Function('require', 'module', 'exports', npm.mods[url])(r => load('', r), built, built.exports); }
      catch (e) { cache.delete(url); throw e; }
    }
    return cache.get(url).exports;
  }
  // A packaged file of the same name wins over a built-in module.
  if (Object.hasOwn(sdk, request) && !['.js', '.ts'].some(x => Object.hasOwn(files, request + x))) {
    if (!cache.has(request)) {
      const built = { exports: {} };
      new Function('require', 'module', 'exports', 'host', sdk[request])(r => load('', r), built, built.exports, host);
      cache.set(request, built);
    }
    return cache.get(request).exports;
  }
  const base = resolve(/^\\.\\.?\\//.test(request) ? from : '', request);
  const path = [base, ...['.ts', '.js', '.tsx', '.jsx', '.json'].map(x => base + x), ...['.ts', '.js', '.tsx', '.jsx'].map(x => base + '/index' + x)].find(p => /\\.(tsx?|jsx?|json)$/i.test(p) && Object.hasOwn(files, p));
  if (!path) throw new Error('Module not found: ' + request + (from ? ' (from ' + from + ')' : ''));
  if (cache.has(path)) return cache.get(path).exports;
  const module = { exports: {} };
  cache.set(path, module);
  try {
    if (/\\.json$/i.test(path)) module.exports = JSON.parse(files[path]);
    else new Function('require', 'module', 'exports', 'host', 'console', files[path] + '\\n//# sourceURL=' + path)(
      r => load(path, r), module, module.exports, host, logger);
  } catch (e) {
    cache.delete(path);
    if (e && typeof e === 'object' && !e.file) e.file = path;
    throw e;
  }
  return module.exports;
};
const logger = { log: say('log'), warn: say('warn'), error: say('error'), info: say('log'), debug: say('log') };
setInterval(() => post({ method: 'ping' }), 1000);
// iOS keeps the keyboard open on taps outside a field, so close it. A drag is a scroll, not a tap.
if (typeof addEventListener === 'function') {
  let from;
  addEventListener('touchstart', e => { from = e.touches[0]; }, { capture: true, passive: true });
  addEventListener('touchend', e => {
    const to = e.changedTouches[0];
    if (!from || Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) > 10) return;
    if (!e.target.closest?.('input,textarea,select,label,button,a,[contenteditable]')) document.activeElement?.blur?.();
  }, { capture: true, passive: true });
}
new run('host', 'console', 'require', 'throw new Error()')().catch(probe => {
  base = at(probe) - 1;
  for (const e of broken) fail(e);
  // Page scripts share the global scope, like in a browser.
  if (scripts.length) { window.host = host; window.require = r => load('', r); Object.assign(console, logger); }
  for (const s of scripts) {
    try { (0, eval)(s.code + '\\n//# sourceURL=' + s.path); }
    catch (e) { if (e && typeof e === 'object' && !e.file) e.file = s.path; fail(e); }
  }
  try {
    new run('host', 'console', 'require', ${source})(host, logger, r => load('', r)).then(done, fail);
  } catch (e) { post({ method: 'error', name: e && e.name, text: String(e && e.message || e) }); }
});
})()</script>`;
}

/** D-11 probe: a hand-assembled module exporting add(i32, i32). */
export const WASM_SAMPLE = `const bytes = new Uint8Array([0,97,115,109,1,0,0,0, 1,7,1,96,2,127,127,1,127, 3,2,1,0, 7,7,1,3,97,100,100,0,0, 10,9,1,7,0,32,0,32,1,106,11]);
const { instance } = await WebAssembly.instantiate(bytes);
return instance.exports.add(2, 3);`;
