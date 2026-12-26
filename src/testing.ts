/** Device checks for this patch, shown in Settings > Testing. Replace the list in every patch. */
const ADD_WASM = 'AGFzbQEAAAABBwFgAn9/AX8DAgEABwcBA2FkZAAACgkBBwAgACABags=';
const code = "const { add } = await host.wasm('add.wasm');\nreturn add(2, 3);";
const app = (id: string, name: string) => ({ id: `test-${id}`, name, code, files: { 'add.wasm': ADD_WASM } });

export type Check = { title: string; steps: string[]; app?: ReturnType<typeof app>; zip?: 'good' | 'broken' };

export const CHECKS: Check[] = [
  {
    title: '1. Load WASM',
    steps: ['Tap Run.', 'Pass: the bottom panel shows Done and "Result: 5".'],
    app: app('wasm', 'Test 0.17.0 WASM'),
  },
  {
    title: '2. Editor',
    steps: [
      'Tap Open editor.',
      'Pass: only files and code show, with a gear beside Run.',
      'Tap the gear: name, folder, tags, storage, TypeScript and Delete show. Tap the checkmark to return.',
      'Tap add.wasm: a message appears and the code stays visible.',
    ],
    app: app('editor', 'Test 0.17.0 Editor'),
  },
  {
    title: '3. ZIP import',
    steps: [
      'Tap Save ZIP, then Save to Files.',
      'Go to Home, tap +, Import file, pick test-0.17.0.zip.',
      'Tap Run. Pass: "Result: 5".',
    ],
    app: app('zip', 'Test 0.17.0 ZIP'),
    zip: 'good',
  },
  {
    title: '4. Broken ZIP',
    steps: ['Tap Save ZIP, then Save to Files.', 'Go to Home, tap +, Import file, pick test-broken.zip.', 'Pass: "Not a valid ZIP archive".'],
    app: app('broken', 'Test 0.17.0 broken'),
    zip: 'broken',
  },
];
