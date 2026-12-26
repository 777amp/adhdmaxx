/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.24.0';

type Extra = { files?: Record<string, string> };
const app = (id: string, name: string, code: string, extra: Extra = {}) => ({ id: `test-${id}`, name, code, storage: false, ...extra });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference' | 'permissions'; app?: ReturnType<typeof app>; expect?: string };

const page = (html: string) => ({ files: { 'index.html': html } });
const bar = 'position:fixed;left:16px;right:16px;bottom:var(--host-safe-bottom)';

export const CHECKS: Check[] = [
  {
    title: 'Theme colors',
    steps: ['Tap Run.', 'In Control Center, long-press brightness and switch Dark Mode, with Settings > Theme on System.'],
    pass: 'A card with readable text and a blue line, in both light and dark.',
    open: 'run',
    app: app('theme', 'Test 0.24.0 theme', '', page('<div style="background:var(--host-fill);border-radius:12px;padding:16px">Body text<div style="color:var(--host-tint)">Tint line</div></div>')),
  },
  {
    title: 'Home indicator',
    steps: ['Tap Run.'],
    pass: 'The bottom button sits fully above the home indicator.',
    open: 'run',
    app: app('safe', 'Test 0.24.0 safe area', '', page(`<button style="${bar}">Bottom button</button>`)),
  },
  {
    title: 'Keyboard',
    steps: ['Tap Run.', 'Tap the field at the bottom and type.', 'Tap Done above the keyboard.'],
    pass: 'The field stays above the keyboard, then returns to the bottom.',
    open: 'run',
    app: app('keys', 'Test 0.24.0 keyboard', "console.log('The console hides while typing');", page(`<input placeholder="Type here" style="${bar}">`)),
  },
];
