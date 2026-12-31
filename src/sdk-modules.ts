/** Built-in modules a mini-app loads with require('sdk/name'). Each is CommonJS source run inside the guest. */
export const SDK_MODULES: Record<string, string> = {
  // I-08. Needs Allow storage. Writes are queued so quick taps cannot overwrite each other.
  'sdk/store': `let queue = Promise.resolve();
const serial = (job) => (queue = queue.then(job, job));
exports.value = (key, initial) => ({
  get: async () => (await host.storage.get(key)) ?? initial,
  set: (next) => serial(async () => { await host.storage.set(key, next); return next; }),
});
exports.collection = (key) => {
  const all = async () => (await host.storage.get(key)) ?? [];
  const change = (edit) => serial(async () => { const next = edit(await all()); await host.storage.set(key, next); return next; });
  return {
    all,
    add: (item) => change((list) => [...list, { ...item, id: list.reduce((n, x) => Math.max(n, x.id), 0) + 1 }]),
    update: (id, patch) => change((list) => list.map((x) => (x.id === id ? { ...x, ...patch, id } : x))),
    remove: (id) => change((list) => list.filter((x) => x.id !== id)),
  };
};`,
  'sdk/format': `const plural = (n, word, many) => n + ' ' + (n === 1 ? word : many || word + 's');
exports.plural = plural;
exports.bytes = (n) => (n < 1000 ? n + ' B' : n < 1e6 ? (n / 1000).toFixed(1) + ' KB' : (n / 1e6).toFixed(1) + ' MB');
exports.ago = (time, now = Date.now()) => {
  const s = Math.max(0, Math.floor((now - time) / 1000));
  if (s < 60) return 'just now';
  const [size, word] = s < 3600 ? [60, 'minute'] : s < 86400 ? [3600, 'hour'] : [86400, 'day'];
  return plural(Math.floor(s / size), word) + ' ago';
};`,
  // I-09. Builders for host.ui trees. False, null and nested lists of children are flattened away.
  'sdk/ui': `const kids = (list) => list.flat(Infinity).filter(Boolean);
const text = (value, props) => ({ type: 'text', value: String(value), ...props });
const column = (...children) => ({ type: 'column', gap: 12, padding: 16, children: kids(children) });
const row = (...children) => ({ type: 'row', gap: 8, align: 'center', children: kids(children) });
const section = (title, ...children) => ({ type: 'section', title, children: kids(children) });
const caption = (value) => text(value, { style: 'caption', color: 'dim' });
Object.assign(exports, {
  text, column, row, section, caption,
  title: (value) => text(value, { style: 'title' }),
  button: (title, onPress, props) => ({ type: 'button', title, onPress, ...props }),
  field: (label, value, onChange, props) => ({ type: 'input', label, value: String(value), onChange, ...props }),
  stat: (label, value) => section(undefined, caption(label), text(value, { style: 'headline' })),
  list: (items, render, empty = 'Nothing yet') => (items.length ? section(undefined, items.map(render)) : caption(empty)),
  confirm: (title, action, onPress) => ({ type: 'menu', style: 'sheet', title, items: [{ title: action, onPress, destructive: true }] }),
});`,
};
