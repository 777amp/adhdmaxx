/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.28.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'UI diagnostics',
    steps: ['Tap Run.', 'Read the orange warning, then tap Break.', 'Tap the list button at the top.'],
    pass: "A red error says \"did you mean 'button'\", the screen stays, and the console lists the components.",
    open: 'run',
    expect: 'ready',
    app: app('diag', 'Test 0.28.0 diagnostics', `await host.ui.render({ type: 'column', gap: 12, children: [
  { type: 'input', label: 'No onChange', value: 'hello' },
  { type: 'button', title: 'Break', onPress: () => host.ui.render({ type: 'buton' }) },
] });
return 'ready';`),
  },
  {
    title: 'Code colors',
    steps: ['Tap Open editor.', 'Tap the middle of the word hello, type abc quickly, then delete it.', 'Add a new line: // my note'],
    pass: 'Keywords, text, numbers and comments have colors. The cursor never jumps.',
    open: 'edit',
    expect: 'hello 3',
    app: app('colors', 'Test 0.28.0 colors', `// Colors follow the language
const word = 'hello';
function add(a, b) { return a + b; }
return word + ' ' + add(1, 2);`),
  },
];
