import { imagePlan } from './image.ts';
import type { MiniApp, Request } from './core.ts';
import { HostError } from './errors.ts';
import type { GrantStore } from './folders.ts';
import { checkPath } from './fs.ts';

export interface PaperBridge {
  imageVersion?: () => number;
  previewVersion?: () => number;
  processDocument(token: string, json: string): Promise<unknown>;
  cancelDocument(token: string): Promise<void>;
}
let sequence = 0;
/** Document work shares the run's abort map but is not a network request. */
export const documentRequests = new WeakSet<AbortController>();
const invalid = (s: string): never => {
  throw new HostError('invalid', s);
};
type Obj = Record<string, unknown>;
function object(v: unknown): Obj {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return invalid('Expected document options');
  return v as Obj;
}
export const documentResolver =
  (app: MiniApp, grants: Awaited<ReturnType<GrantStore['load']>>) =>
  (input: unknown, output = false) => {
    const f = typeof input === 'string' ? { path: input } : object(input);
    const path = f.path ?? '';
    if (typeof path !== 'string' || path.length > 500 || /[\\\0]/.test(path) || (path && path.split('/').some((p) => !p || p === '.' || p === '..'))) return invalid('Expected relative path');
    if (f.id !== undefined) {
      const grant = grants.find((g) => g.id === f.id);
      if (!grant) throw new HostError('permission', 'Pick this file or folder first');
      if (grant.file ? output || path !== '' : !path) return invalid('Use a folder for destinations and an empty path for picked files');
      return { bookmark: grant.bookmark, path };
    }
    if (!app.storage) throw new HostError('permission', 'Allow storage for workspace documents');
    if (!/^[a-zA-Z0-9_-]+$/.test(app.id) || !path) return invalid('Invalid workspace reference');
    const area = f.area ?? (output ? 'exports' : 'documents');
    if (!['documents', 'exports', 'assets', 'user-data'].includes(String(area)) || typeof area !== 'string' || (output && area === 'user-data')) return invalid('Invalid workspace area');
    if (area === 'user-data') checkPath(path);
    return { area, owner: app.id, path };
  };

export async function paperCall(bridge: PaperBridge | null, store: GrantStore, app: MiniApp, m: Request, requests: Map<number, AbortController>) {
  const image = m.method.startsWith('image.');
  if (image && bridge?.imageVersion?.() !== 1) throw new HostError('unsupported', 'Image processing needs the 0.82 IPA');
  if (!bridge) throw new HostError('unsupported', 'PDFKit and Quick Look need the 0.81 IPA');
  if (requests.has(m.id)) throw new HostError('conflict', 'Duplicate request');
  const c = new AbortController();
  documentRequests.add(c);
  requests.set(m.id, c);
  const token = 'paper-' + Date.now() + '-' + ++sequence;
  let started = false;
  c.signal.addEventListener(
    'abort',
    () => {
      if (started) void bridge.cancelDocument(token).catch(() => {});
    },
    { once: true },
  );
  try {
    const v = object(m.value);
    const plan = image ? imagePlan(m.method, v) : undefined;
    const refs: unknown[] = plan?.files ?? (Array.isArray(v.files) ? v.files : []);
    if (refs.length > 32) throw new HostError('limit', 'At most 32 input files');
    const grants = app.folders ? await store.load(app.id) : [];
    const ref = documentResolver(app, grants);
    const files = refs.map((f) => ref(f));
    const writes = m.method === 'image.process' || m.method === 'pdf.compose' || m.method === 'pdf.render';
    const dest = writes ? ref(v.to, true) : undefined;
    if (image && writes && !/\.(jpe?g|png|heic|tiff?|gif)$/i.test(dest!.path)) return invalid('Use a .jpg, .png, .heic, .tiff or .gif destination');
    if (!image && writes && !(m.method === 'pdf.render' ? /\.png$/i : /\.pdf$/i).test(dest!.path)) return invalid('Expected a new .png or .pdf destination');
    if (!files.length && m.method !== 'image.filters' && m.method !== 'pdf.compose') return invalid('Missing input');
    if (c.signal.aborted) throw new HostError('cancelled', 'Document operation stopped');
    const payload = plan ? { ...plan, op: m.method, files, dest } : { op: m.method, files, dest, pages: v.pages, passwords: v.passwords, page: v.page, index: v.index, maxPixels: v.maxPixels };
    started = true;
    try {
      const result = await bridge.processDocument(token, JSON.stringify(payload));
      return writes ? { ...object(result), file: dest && 'area' in dest ? { area: dest.area, path: dest.path } : v.to } : result;
    } catch (e) {
      const err = e as { code?: string; message?: string };
      const code = err.code;
      throw new HostError(
        code === 'permission' || code === 'invalid' || code === 'limit' || code === 'conflict' || code === 'unsupported' || code === 'cancelled' ? code : 'failed',
        err.message ?? 'Document operation failed',
      );
    }
  } finally {
    if (requests.get(m.id) === c) requests.delete(m.id);
  }
}
