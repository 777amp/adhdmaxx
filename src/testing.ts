/** Device checks for this patch, shown in Settings > Testing. Replace the list in every patch. */
const app = (id: string, name: string, code: string, storage = true) => ({ id: `test-${id}`, name, code, storage });

export type Check = { title: string; steps: string[]; open: 'run' | 'edit'; app: ReturnType<typeof app>; expect: string };

export const CHECKS: Check[] = [
  {
    title: '1. App files',
    steps: ['Tap Run.', 'Pass: "Result: hi notes/a.txt 0 1".'],
    open: 'run',
    expect: 'hi notes/a.txt 0 1',
    app: app('files', 'Test 0.18.0 files', `await host.fs.write('notes/a.txt', 'hi');
const text = await host.fs.read('notes/a.txt');
const list = await host.fs.list();
await host.fs.remove('notes/a.txt');
return [text, list.join(), (await host.fs.list()).length, host.capabilities.fs].join(' ');`),
  },
  {
    title: '2. Files survive restart',
    steps: ['Tap Run and note the number.', 'Force-quit Expo Go, reopen, come back here, tap Run.', 'Pass: the number is one higher.'],
    open: 'run',
    expect: '1',
    app: app('persist', 'Test 0.18.0 persist', `const n = Number((await host.fs.read('count.txt')) ?? 0) + 1;
await host.fs.write('count.txt', String(n));
return n;`),
  },
  {
    title: '3. Permission off',
    steps: ['Tap Run.', 'Pass: red "Storage permission not granted".'],
    open: 'run',
    expect: 'Storage permission not granted',
    app: app('denied', 'Test 0.18.0 denied', "return await host.fs.read('a.txt');", false),
  },
  {
    title: '4. Gear on a running app',
    steps: [
      'Tap Run, then the gear beside Stop: the editor opens.',
      'Change "one" to "two", tap Run (play): "Result: two".',
      'Tap back once: you are on this Testing screen.',
    ],
    open: 'run',
    expect: 'one',
    app: app('gear', 'Test 0.18.0 gear', "return 'one';"),
  },
];
