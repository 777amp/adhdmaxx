/** Device checks for this patch, shown in Settings > Testing. Replace the list in every patch. */
type Grant = { secrets?: boolean; hosts?: string[] };
const app = (id: string, name: string, code: string, grant: Grant = {}) => ({ id: `test-${id}`, name, code, storage: false, ...grant });

export type Check = { title: string; steps: string[]; open: 'run' | 'edit'; app: ReturnType<typeof app>; expect: string };

export const CHECKS: Check[] = [
  {
    title: '1. Secrets',
    steps: ['Tap Run.', 'Pass: "Result: s3cret null".'],
    open: 'run',
    expect: 's3cret null',
    app: app('secret', 'Test 0.19.0 secrets', `await host.secrets.set('token', 's3cret');
const saved = await host.secrets.get('token');
await host.secrets.remove('token');
return saved + ' ' + (await host.secrets.get('token'));`, { secrets: true }),
  },
  {
    title: '2. Secrets survive restart',
    steps: ['Tap Run and note the number.', 'Force-quit Expo Go, reopen, come back here, tap Run.', 'Pass: the number is one higher.'],
    open: 'run',
    expect: '1',
    app: app('keep', 'Test 0.19.0 keep', `const n = Number((await host.secrets.get('count')) ?? 0) + 1;
await host.secrets.set('count', String(n));
return n;`, { secrets: true }),
  },
  {
    title: '3. Allowed request',
    steps: ['Needs internet. Tap Run.', 'Pass: "Result: 200 true".'],
    open: 'run',
    expect: '200 true',
    app: app('net', 'Test 0.19.0 network', `const res = await host.fetch('https://example.com/');
return res.status + ' ' + res.text.includes('Example Domain');`, { hosts: ['example.com'] }),
  },
  {
    title: '4. Blocked request',
    steps: ['Tap Run.', 'Pass: red "Host not allowed: expo.dev".'],
    open: 'run',
    expect: "Host not allowed: expo.dev. Add it in the app's settings.",
    app: app('block', 'Test 0.19.0 blocked', "return (await host.fetch('https://expo.dev/')).status;", { hosts: ['example.com'] }),
  },
  {
    title: '5. Permission settings',
    steps: ['Tap Open editor, then the gear.', 'Pass: "Allow secrets" is on and "Allowed hosts" reads example.com.'],
    open: 'edit',
    expect: 'ok',
    app: app('perm', 'Test 0.19.0 permissions', "return 'ok';", { secrets: true, hosts: ['example.com'] }),
  },
];
