/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.29.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'edit' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'Line numbers and indent',
    steps: ['Tap Open editor.', 'Tap at the end of the first line and press Return.', 'Type a very long line, then tap the two indent buttons at the bottom.'],
    pass: 'Numbers line up with their lines, the new line is indented, long lines scroll sideways and the cursor stays visible.',
    open: 'edit',
    expect: '3',
    app: app('lines', 'Test 0.29.0 indent', `function add(a, b) {
  return a + b;
}
return add(1, 2);`),
  },
  {
    title: 'Undo and redo',
    steps: ['Tap Open editor.', 'Type a few words, then tap the left arrow until they are gone.', 'Tap the right arrow.'],
    pass: 'Undo removes your typing in steps and redo brings it back.',
    open: 'edit',
    expect: 'ok',
    app: app('undo', 'Test 0.29.0 undo', `// Type below this line
return 'ok';`),
  },
  {
    title: 'Search and replace',
    steps: ['Tap Open editor, then the magnifying glass.', 'Find cat, tap the down arrow twice.', 'Replace with dog, tap All, then Undo.'],
    pass: 'The current match is yellow and moves, All changes three words, Undo restores them.',
    open: 'edit',
    expect: 'cat cat',
    app: app('find', 'Test 0.29.0 search', `const cat = 'cat';
return cat + ' ' + cat;`),
  },
];
