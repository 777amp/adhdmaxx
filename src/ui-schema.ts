import { richCommand, richRuns, dragItems, kinds } from './interaction-schema.ts';
import type { RichRun, RichCommand, DragItem, DragPayload } from '../sdk/host.d.ts';
/** Native UI schema, version 1. Guest trees are untrusted: only known components and props pass. */
import { HostError } from './errors.ts';
export const UI_VERSION = 1;
export const UI_LIMITS = { depth: 10, nodes: 500, text: 10_000, image: 2_000_000 };

type Check = (value: unknown) => boolean;
type Spec = { expects: string; ok: Check };
const num = (min: number, max: number): Spec => ({ expects: `a number from ${min} to ${max}`, ok: (v) => typeof v === 'number' && v >= min && v <= max });
const str = (max: number): Spec => ({ expects: `text of at most ${max} characters`, ok: (v) => typeof v === 'string' && v.length <= max });
const oneOf = (...list: string[]): Spec => ({ expects: list.join(', '), ok: (v) => typeof v === 'string' && list.includes(v) });
const matching = (expects: string, re: RegExp, max: number): Spec => ({ expects, ok: (v) => typeof v === 'string' && v.length <= max && re.test(v) });

const flag: Spec = { expects: 'true or false', ok: (v) => typeof v === 'boolean' };
const action = matching('a function', /^h\d+$/, 20);
const symbol = matching('an SF Symbol name', /^[a-z0-9.]+$/, 64);
const amount = num(-1e9, 1e9);
const options: Spec = { expects: '1 to 50 texts', ok: (v) => Array.isArray(v) && v.length > 0 && v.length <= 50 && v.every(str(100).ok) };
const items: Spec = {
  expects: '1 to 20 items of { title, onPress, icon?, destructive? }',
  ok: (v) =>
    Array.isArray(v) &&
    v.length > 0 &&
    v.length <= 20 &&
    v.every((item) => {
      if (!item || typeof item !== 'object') return false;
      const { title, onPress, icon, destructive, ...rest } = item as Record<string, unknown>;
      return !Object.keys(rest).length && str(100).ok(title) && action.ok(onPress) && (icon === undefined || symbol.ok(icon)) && (destructive === undefined || flag.ok(destructive));
    }),
};

const points: Spec = {
  expects: '1 to 100 points of { x: text, y: number }',
  ok: (v) => Array.isArray(v) && v.length > 0 && v.length <= 100 && v.every((p) => !!p && typeof p === 'object' && Object.keys(p).length === 2 && str(100).ok(p.x) && amount.ok(p.y)),
};
const rows: Spec = { expects: '1 to 50 different texts', ok: (v) => options.ok(v) && new Set(v as string[]).size === (v as string[]).length };

const box = { gap: num(0, 64), padding: num(0, 64), align: oneOf('start', 'center', 'end', 'stretch') };
const tone = oneOf('text', 'dim', 'tint', 'danger', 'warn');

export const SCHEMA = {
  column: { props: box, required: [], children: true },
  row: { props: box, required: [], children: true },
  section: { props: { title: str(100) }, required: [], children: true },
  spacer: { props: { size: num(0, 200) }, required: [], children: false },
  divider: { props: {}, required: [], children: false },
  text: {
    props: { value: str(UI_LIMITS.text), style: oneOf('title', 'headline', 'body', 'caption', 'code'), color: tone, align: oneOf('left', 'center', 'right') },
    required: ['value'],
    children: false,
  },
  icon: { props: { name: symbol, size: num(8, 128), color: tone, label: str(200) }, required: ['name'], children: false },
  image: {
    props: { src: matching('a PNG or JPEG data: URL', /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/, UI_LIMITS.image), height: num(16, 1000), label: str(200) },
    required: ['src'],
    children: false,
  },
  button: { props: { title: str(100), onPress: action, style: oneOf('filled', 'plain', 'danger'), icon: symbol, disabled: flag, label: str(200) }, required: ['title', 'onPress'], children: false },
  chart: { props: { kind: oneOf('bar', 'line', 'area', 'point', 'pie'), data: points, height: num(80, 600), title: str(100) }, required: ['data'], children: false },
  richText: {
    props: {
      runs: { expects: 'valid attributed runs', ok: richRuns },
      revision: { expects: 'a revision', ok: (v: unknown) => Number.isSafeInteger(v) },
      height: num(100, 800),
      label: str(160),
      command: { expects: 'a formatting command', ok: richCommand },
      onEvent: action,
    },
    required: ['runs', 'onEvent'],
    children: false,
  },
  transfer: {
    props: {
      items: { expects: 'distinct typed drag items', ok: dragItems },
      columns: { expects: '1–6 columns', ok: (v: unknown) => Number.isInteger(v) && num(1, 6).ok(v) },
      accept: { expects: 'accepted drag types', ok: (v: unknown) => Array.isArray(v) && v.length <= 4 && v.every(oneOf(...kinds).ok) },
      external: oneOf('import', 'export', 'both'),
      label: str(120),
      onChange: action,
      onEvent: action,
    },
    required: ['items', 'onEvent'],
    children: false,
  },
  reorder: { props: { items: rows, onChange: action }, required: ['items', 'onChange'], children: false },
  menu: { props: { title: str(100), style: oneOf('menu', 'sheet'), items }, required: ['title', 'items'], children: false },
  contextMenu: { props: { items }, required: ['items'], children: true },
  slider: { props: { title: str(100), value: amount, min: amount, max: amount, step: num(0.000001, 1e6), onChange: action }, required: ['value', 'onChange'], children: false },
  progress: { props: { title: str(100), value: num(0, 1) }, required: [], children: false },
  sheet: { props: { title: str(100), open: flag, onClose: action }, required: ['open', 'onClose'], children: true },
  input: {
    props: {
      value: str(UI_LIMITS.text),
      label: str(100),
      placeholder: str(200),
      keyboard: oneOf('default', 'number', 'decimal', 'email', 'url'),
      secure: flag,
      multiline: flag,
      onChange: action,
      onSubmit: action,
    },
    required: [],
    children: false,
  },
  toggle: { props: { title: str(100), value: flag, onChange: action }, required: ['title', 'value', 'onChange'], children: false },
  stepper: { props: { title: str(100), value: amount, min: amount, max: amount, step: num(0.000001, 1e6), onChange: action }, required: ['title', 'value', 'onChange'], children: false },
  picker: { props: { title: str(100), value: str(100), options, onChange: action }, required: ['title', 'options', 'onChange'], children: false },
  datetime: { props: { title: str(100), value: num(0, 8.64e15), min: num(0, 8.64e15), onChange: action }, required: ['title', 'value', 'onChange'], children: false },
  navigation: { props: { onBack: action }, required: ['onBack'], children: true },
  screen: { props: { title: str(100) }, required: [], children: true },
} satisfies Record<string, { props: Record<string, Spec>; required: string[]; children: boolean }>;

export type NodeType = keyof typeof SCHEMA;
export type Align = 'start' | 'center' | 'end' | 'stretch';
export type Tone = 'text' | 'dim' | 'tint' | 'danger' | 'warn';
export type UiNode =
  | { type: 'richText'; runs: RichRun[]; revision?: number; command?: RichCommand; height?: number; label?: string; onEvent: string }
  | { type: 'transfer'; items: DragItem[]; columns?: number; accept?: DragPayload['kind'][]; label?: string; external?: 'import' | 'export' | 'both'; onEvent: string; onChange?: string }
  | { type: 'column' | 'row'; gap?: number; padding?: number; align?: Align; children?: UiNode[] }
  | { type: 'section'; title?: string; children?: UiNode[] }
  | { type: 'spacer'; size?: number }
  | { type: 'divider' }
  | { type: 'text'; value: string; style?: 'title' | 'headline' | 'body' | 'caption' | 'code'; color?: Tone; align?: 'left' | 'center' | 'right' }
  | { type: 'icon'; name: string; size?: number; color?: Tone; label?: string }
  | { type: 'image'; src: string; height?: number; label?: string }
  | { type: 'button'; title: string; onPress: string; style?: 'filled' | 'plain' | 'danger'; icon?: string; disabled?: boolean; label?: string }
  | { type: 'chart'; kind?: 'bar' | 'line' | 'area' | 'point' | 'pie'; data: { x: string; y: number }[]; height?: number; title?: string }
  | { type: 'reorder'; items: string[]; onChange: string }
  | { type: 'menu'; title: string; style?: 'menu' | 'sheet'; items: { title: string; onPress: string; icon?: string; destructive?: boolean }[] }
  | { type: 'contextMenu'; items: { title: string; onPress: string; icon?: string; destructive?: boolean }[]; children?: UiNode[] }
  | { type: 'slider'; title?: string; value: number; min?: number; max?: number; step?: number; onChange: string }
  | { type: 'progress'; title?: string; value?: number }
  | { type: 'sheet'; title?: string; open: boolean; onClose: string; children?: UiNode[] }
  | {
      type: 'input';
      value?: string;
      label?: string;
      placeholder?: string;
      keyboard?: 'default' | 'number' | 'decimal' | 'email' | 'url';
      secure?: boolean;
      multiline?: boolean;
      onChange?: string;
      onSubmit?: string;
    }
  | { type: 'toggle'; title: string; value: boolean; onChange: string }
  | { type: 'stepper'; title: string; value: number; min?: number; max?: number; step?: number; onChange: string }
  | { type: 'picker'; title: string; value?: string; options: string[]; onChange: string }
  | { type: 'datetime'; title: string; value: number; min?: number; onChange: string }
  | { type: 'navigation'; onBack: string; children?: UiNode[] }
  | { type: 'screen'; title?: string; children?: UiNode[] };

const distance = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length]!;
};

/** " (did you mean 'x'?)" for a near miss, else nothing. */
function suggest(word: string, known: string[]): string {
  const near = word.length <= 40 ? known.find((k) => distance(word.toLowerCase(), k.toLowerCase()) <= (k.length > 4 ? 2 : 1)) : undefined;
  return near ? ` (did you mean '${near}'?)` : '';
}

/** Returns a clean copy of the tree, or throws naming the bad node. */
export function parseUi(message: unknown): UiNode {
  const { version, root } = (message ?? {}) as { version?: unknown; root?: unknown };
  if (version !== UI_VERSION) throw new HostError('unsupported', `Unsupported UI version: ${String(version)}`);
  let count = 0,
    interactive = 0;
  const visit = (node: unknown, path: string, depth: number, parent = ''): UiNode => {
    const fail = (why: string) => new HostError('invalid', `${why} at ${path}`);
    if (!node || typeof node !== 'object' || Array.isArray(node)) throw fail('Expected a component');
    if (depth > UI_LIMITS.depth) throw fail(`Deeper than ${UI_LIMITS.depth}`);
    if (++count > UI_LIMITS.nodes) throw fail(`More than ${UI_LIMITS.nodes} components`);
    const { type, children, ...props } = node as Record<string, unknown>;
    if (typeof type !== 'string' || !Object.hasOwn(SCHEMA, type)) throw fail(`Unknown component '${String(type).slice(0, 40)}'${suggest(String(type), Object.keys(SCHEMA))}`);
    if (type === 'navigation' && depth > 1) throw fail('navigation must be the root');
    if ((type === 'screen') !== (parent === 'navigation')) throw fail('navigation holds screens, and screens go only in navigation');
    if (type === 'navigation' && !(Array.isArray(children) && children.length > 0 && children.length <= 10)) throw fail('navigation needs 1 to 10 screens');
    const spec: { props: Record<string, Spec>; required: string[]; children: boolean } = SCHEMA[type as NodeType];
    for (const [key, value] of Object.entries(props)) {
      if (!Object.hasOwn(spec.props, key)) throw fail(`${type} has no '${key.slice(0, 40)}'${suggest(key, Object.keys(spec.props))}`);
      if (!spec.props[key]!.ok(value)) throw fail(`${type}.${key} must be ${spec.props[key]!.expects}`);
    }
    for (const key of spec.required) if (props[key] === undefined) throw fail(`${type} needs '${key}'`);
    if (type === 'richText' || type === 'transfer') {
      interactive += type === 'richText' ? 5 : Math.max(1, (props.items as unknown[]).length);
      if (interactive > 100) throw fail('Too many native interaction views');
    }
    if (children === undefined) return { type, ...props } as UiNode;
    if (!spec.children || !Array.isArray(children)) throw fail(`${type} cannot have these children`);
    return { type, ...props, children: children.map((child, i) => visit(child, `${path}.children[${i}]`, depth + 1, type)) } as UiNode;
  };
  return visit(root, 'root', 1);
}
