/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.26.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'Keyboard closes',
    steps: ['Tap Run.', 'Tap the field, type, then tap empty space below it.'],
    pass: 'The keyboard closes.',
    open: 'run',
    app: app('keys', 'Test 0.26.0 keyboard', '', { files: { 'index.html': '<input placeholder="Type here">' } }),
  },
  {
    title: 'Buttons and state',
    steps: ['Tap Run.', 'Tap Add three times quickly, then Reset.'],
    pass: 'The count reaches 3, then returns to 0. Reset is faded at 0.',
    open: 'run',
    expect: 'ready',
    app: app('count', 'Test 0.26.0 counter', `await host.ui.mount({ count: 0 }, (state, set) => ({ type: 'column', gap: 16, children: [
  { type: 'text', value: String(state.count), style: 'title', align: 'center' },
  { type: 'button', title: 'Add', icon: 'plus', onPress: () => set({ count: state.count + 1 }) },
  { type: 'button', title: 'Reset', style: 'danger', disabled: state.count === 0, onPress: () => set({ count: 0 }) },
] }));
return 'ready';`),
  },
  {
    title: 'Menu and sheet',
    steps: ['Tap Run.', 'Tap Actions, then Open sheet.', 'Swipe the sheet down, open it again, tap Done.'],
    pass: 'The sheet opens and closes both times.',
    open: 'run',
    expect: 'ready',
    app: app('sheet', 'Test 0.26.0 sheet', `await host.ui.mount({ open: false }, (state, set) => ({ type: 'column', children: [
  { type: 'menu', title: 'Actions', items: [{ title: 'Open sheet', onPress: () => set({ open: true }) }] },
  { type: 'sheet', title: 'Sheet', open: state.open, onClose: () => set({ open: false }), children: [{ type: 'text', value: 'Inside the sheet' }] },
] }));
return 'ready';`),
  },
];
