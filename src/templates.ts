/** I-10: starting points for new mini-apps. They are built in, so storage is already allowed where used. */
export const TEMPLATES: { name: string; storage: boolean; code: string }[] = [
  { name: 'Counter', storage: true, code: `const ui = require('sdk/ui');
const saved = require('sdk/store').value('count', 0);

await host.ui.mount({ count: await saved.get() }, (s, set) => {
  const change = async (count) => set({ count: await saved.set(count) });
  return ui.column(
    ui.stat('Count', s.count),
    ui.button('Add one', () => change(s.count + 1), { style: 'filled' }),
    ui.confirm('More', 'Reset', () => change(0)),
  );
});` },
  { name: 'To-do list', storage: true, code: `const ui = require('sdk/ui');
const { plural } = require('sdk/format');
const todos = require('sdk/store').collection('todos');

await host.ui.mount({ items: await todos.all(), draft: '' }, (s, set) => {
  const add = async () => {
    const title = s.draft.trim();
    if (title) set({ draft: '', items: await todos.add({ title, done: false }) });
  };
  return ui.column(
    ui.field('New task', s.draft, (draft) => set({ draft }), { onSubmit: add }),
    ui.button('Add', add, { style: 'filled' }),
    ui.list(s.items, (item) => ui.row(
      { type: 'toggle', title: item.title, value: item.done, onChange: async (done) => set({ items: await todos.update(item.id, { done }) }) },
      ui.confirm('Edit', 'Delete', async () => set({ items: await todos.remove(item.id) })),
    ), 'No tasks'),
    ui.caption(plural(s.items.filter((x) => !x.done).length, 'task') + ' left'),
  );
});` },
  { name: 'Notes', storage: true, code: `const ui = require('sdk/ui');
const { ago } = require('sdk/format');
const notes = require('sdk/store').collection('notes');

await host.ui.mount({ items: await notes.all(), open: 0 }, (s, set) => {
  const note = s.items.find((x) => x.id === s.open);
  const create = async () => {
    const items = await notes.add({ body: '', time: Date.now() });
    set({ items, open: items[items.length - 1].id });
  };
  return { type: 'navigation', onBack: () => set({ open: 0 }), children: [
    { type: 'screen', title: 'Notes', children: [ui.column(
      ui.button('New note', create, { style: 'filled' }),
      ui.list(s.items, (x) => ui.column(
        ui.button(x.body.split('\\n')[0].slice(0, 60) || 'Empty note', () => set({ open: x.id })),
        ui.caption(ago(x.time)),
      ), 'No notes'),
    )] },
    note && { type: 'screen', title: 'Note', children: [ui.column(
      ui.field('Text', note.body, async (body) => set({ items: await notes.update(note.id, { body, time: Date.now() }) }), { multiline: true }),
      ui.confirm('More', 'Delete note', async () => set({ items: await notes.remove(note.id), open: 0 })),
    )] },
  ].filter(Boolean) };
});` },
  { name: 'Converter', storage: false, code: `const ui = require('sdk/ui');
const units = { 'km to miles': (n) => n * 0.621371, 'kg to pounds': (n) => n * 2.20462, '°C to °F': (n) => n * 1.8 + 32 };

await host.ui.mount({ unit: 'km to miles', input: '10' }, (s, set) => {
  const n = Number(s.input.replace(',', '.'));
  return ui.column(
    { type: 'picker', title: 'Convert', value: s.unit, options: Object.keys(units), onChange: (unit) => set({ unit }) },
    ui.field('Value', s.input, (input) => set({ input }), { keyboard: 'decimal' }),
    ui.stat('Result', s.input.trim() && Number.isFinite(n) ? Math.round(units[s.unit](n) * 100) / 100 : '—'),
  );
});` },
];
