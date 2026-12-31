import type { RichRun, RichCommand, DragItem } from '../sdk/host.d.ts';
type Fields = Record<string, unknown>;
const record = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);
const only = (v: Fields, keys: string) => Object.keys(v).every((k) => keys.split(' ').includes(k));
const integer = (n: unknown, max: number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;
const text = (s: unknown, max: number): s is string => typeof s === 'string' && s.length <= max;
const link = (v: unknown) => text(v, 2048) && /^https?:\/\/[^\s"<>]+$/i.test(v);
const color = (v: unknown) => text(v, 7) && /^#[0-9a-f]{6}$/i.test(v);
const align = (v: unknown) => typeof v === 'string' && ['left', 'center', 'right', 'justified'].includes(v);
const styles: Record<string, (v: unknown) => boolean> = { color, background: color, link, align, size: (v) => typeof v === 'number' && v >= 8 && v <= 96, heading: (v) => integer(v, 3) && v !== 0 };
export function richRuns(v: unknown): v is RichRun[] {
  let length = 0;
  return (
    Array.isArray(v) &&
    v.length <= 2048 &&
    v.every((r) => {
      if (!record(r) || !text(r.text, 50000)) return false;
      length += r.text.length;
      return (
        length <= 50000 &&
        Object.entries(r).every(([k, x]) => k === 'text' || (Object.hasOwn(styles, k) ? styles[k]!(x) : ['bold', 'italic', 'underline', 'strike'].includes(k) && typeof x === 'boolean'))
      );
    })
  );
}
export function richCommand(v: unknown): v is RichCommand {
  if (!record(v) || !integer(v.id, Number.MAX_SAFE_INTEGER) || typeof v.action !== 'string') return false;
  if (v.action === 'select')
    return only(v, 'id action selection') && record(v.selection) && only(v.selection, 'start length') && integer(v.selection.start, 50000) && integer(v.selection.length, 50000);
  if (Object.hasOwn(styles, v.action)) return only(v, 'id action value') && styles[v.action]!(v.value);
  return only(v, 'id action') && ['bold', 'italic', 'underline', 'strike', 'bullet', 'number', 'focus', 'blur', 'undo', 'redo', 'copy', 'paste', 'cut', 'unlink', 'clear'].includes(v.action);
}
export const kinds = ['text', 'url', 'image', 'file'];
function reference(v: unknown) {
  if (typeof v === 'string') v = { path: v };
  if (!record(v)) return false;
  if (v.id !== undefined) {
    if (!only(v, 'id path') || !text(v.id, 200) || !v.id) return false;
    if (v.path === undefined || v.path === '') return true;
  } else if (!only(v, 'area path') || (v.area !== undefined && !(typeof v.area === 'string' && ['assets', 'documents', 'exports', 'user-data'].includes(v.area)))) return false;
  return text(v.path, 500) && !/[\\\0]/.test(v.path) && v.path.split('/').every((p) => p && p !== '.' && p !== '..');
}
export function dragItems(v: unknown): v is DragItem[] {
  const ids = new Set<string>();
  return (
    Array.isArray(v) &&
    v.length <= 50 &&
    v.every((i) => {
      if (!record(i) || !only(i, 'id label payload') || !text(i.id, 80) || !i.id || ids.has(i.id) || !text(i.label, 120) || !i.label) return false;
      ids.add(i.id);
      const p = i.payload;
      if (!record(p)) return false;
      if (p.kind === 'image' || p.kind === 'file') return only(p, 'kind file') && reference(p.file);
      return only(p, 'kind value') && (p.kind === 'text' ? text(p.value, 10000) : p.kind === 'url' && link(p.value));
    })
  );
}
