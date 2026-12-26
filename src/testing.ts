/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.25.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAKAAAABQCAIAAAARP+ljAAAAkUlEQVR42u3RMQ0AAAzDsEIv9JHoNVkKgjhp9TkLAAuwAAuwAAuwAAMWYAEWYAEWYAEGLMACLMACLMACLMCABViABViABViAAQuwAAuwAAuwAAMWYAEWYAEWYAEWYMACLMACLMACLMCABViABViABViAAVsAWIAFWIAFWIAFGLAAC7AAC7AACzBgARZgARZgrTrQ7QLvkSydVQAAAABJRU5ErkJggg==';

export const CHECKS: Check[] = [
  {
    title: 'Native screen',
    steps: ['Tap Run.'],
    pass: 'A large title, a grouped block, three icons in a row and a teal rectangle. No web styling.',
    open: 'run',
    expect: 'rendered',
    app: app('native', 'Test 0.25.0 native', `await host.ui.render({ type: 'column', gap: 16, children: [
  { type: 'text', value: 'Native UI', style: 'title' },
  { type: 'section', title: 'Details', children: [
    { type: 'text', value: 'Drawn by iOS, not the web page.' },
    { type: 'divider' },
    { type: 'row', gap: 24, children: ['star.fill', 'heart.fill', 'bolt.fill'].map((name) => ({ type: 'icon', name, size: 28, label: name })) },
  ] },
  { type: 'image', src: '${PNG}', height: 80, label: 'Teal rectangle' },
] });
return 'rendered';`),
  },
  {
    title: 'Live update',
    steps: ['Tap Run and watch for 5 seconds.'],
    pass: 'The number counts from 1 to 5 in place, then \'Result: counted\'.',
    open: 'run',
    expect: 'counted',
    app: app('update', 'Test 0.25.0 update', `for (let i = 1; i <= 5; i++) {
  await host.ui.render({ type: 'text', value: 'Count ' + i, style: 'title', align: 'center' });
  await new Promise((done) => setTimeout(done, 1000));
}
return 'counted';`),
  },
  {
    title: 'Bad component',
    steps: ['Tap Run.'],
    pass: 'Red \"Unknown component \'slider\' at root.children[0]\".',
    open: 'run',
    expect: "Unknown component 'slider' at root.children[0]",
    app: app('bad', 'Test 0.25.0 bad', "await host.ui.render({ type: 'column', children: [{ type: 'slider' }] });"),
  },
  {
    title: 'No keyboard bar',
    steps: ['Tap Run.', 'Tap the field, type, then tap empty space.'],
    pass: 'No bar with a checkmark above the keyboard, and tapping away closes it.',
    open: 'run',
    app: app('keys', 'Test 0.25.0 keyboard', '', { files: { 'index.html': '<input placeholder="Type here">' } }),
  },
];
