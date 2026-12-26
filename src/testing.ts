/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.27.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'Form controls',
    steps: ['Tap Run.', 'Type a name quickly, turn News on, tap + twice, pick Blue.', 'Tap Save.'],
    pass: 'The line under Save shows the name, on, 3 and Blue. No typed letters jump or vanish.',
    open: 'run',
    expect: 'ready',
    app: app('form', 'Test 0.27.0 form', `await host.ui.mount({ name: '', news: false, count: 1, color: '', saved: '' }, (s, set) => ({ type: 'column', gap: 12, children: [
  { type: 'input', label: 'Name', placeholder: 'Your name', value: s.name, onChange: (name) => set({ name }) },
  { type: 'toggle', title: 'News', value: s.news, onChange: (news) => set({ news }) },
  { type: 'stepper', title: 'Count', value: s.count, min: 0, max: 5, onChange: (count) => set({ count }) },
  { type: 'picker', title: 'Color', value: s.color, options: ['Red', 'Blue'], onChange: (color) => set({ color }) },
  { type: 'button', title: 'Save', onPress: () => set({ saved: [s.name, s.news ? 'on' : 'off', s.count, s.color].join(', ') }) },
  { type: 'text', value: s.saved },
] }));
return 'ready';`),
  },
  {
    title: 'Screens',
    steps: ['Tap Run.', 'Tap Open, then swipe from the left edge to go back.', 'Tap Open, then Deeper, then Back twice.'],
    pass: 'Screens slide in and out, the title matches, and you end on Home.',
    open: 'run',
    expect: 'ready',
    app: app('nav', 'Test 0.27.0 screens', `const names = ['Home', 'Detail', 'Deeper'];
await host.ui.mount({ depth: 1 }, (s, set) => ({ type: 'navigation', onBack: () => set((now) => ({ depth: Math.max(1, now.depth - 1) })),
  children: names.slice(0, s.depth).map((title, i) => ({ type: 'screen', title, children: [
    { type: 'text', value: title, style: 'title' },
    ...(i < 2 ? [{ type: 'button', title: i ? 'Deeper' : 'Open', onPress: () => set({ depth: i + 2 }) }] : []),
  ] })) }));
return 'ready';`),
  },
];
