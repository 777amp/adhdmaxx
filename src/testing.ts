/** Device checks for this patch, shown in Settings > Testing and once after each update. Replace in every patch. */
export const RELEASE = '0.22.0';

const app = (id: string, name: string, code: string, grant: { notify?: boolean; location?: boolean } = {}) => ({ id: `test-${id}`, name, code, storage: false, ...grant });

export type Check = { title: string; steps: string[]; pass: string; open?: 'run' | 'reference'; app?: ReturnType<typeof app>; expect?: string };

export const CHECKS: Check[] = [
  {
    title: 'Notification',
    steps: ['Tap Run and allow notifications.', 'Stay on the screen for 5 seconds.'],
    pass: 'A banner appears, then the log \"got hello\".',
    open: 'run',
    expect: 'scheduled',
    app: app('notify', 'Test 0.22.0 notify', `await host.on('notification', (n) => console.log('got ' + n.name));
await host.notify.schedule('hello', { title: 'ADHDMaxx test', seconds: 3 });
return 'scheduled';`, { notify: true }),
  },
  {
    title: 'Location',
    steps: ['Tap Run and allow location.'],
    pass: '\"Result: located true\".',
    open: 'run',
    expect: 'located true',
    app: app('location', 'Test 0.22.0 location', `const p = await host.location();
return 'located ' + Number.isFinite(p.latitude);`, { location: true }),
  },
  {
    title: 'Events',
    steps: ['Tap Run and wait for \"Result: listening\".', 'Pull down Control Center, then close it.'],
    pass: 'The log shows \"appstate inactive\" then \"appstate active\".',
    open: 'run',
    expect: 'listening',
    app: app('events', 'Test 0.22.0 events', `await host.on('appstate', (s) => console.log('appstate ' + s));
return 'listening';`),
  },
  {
    title: 'Permission off',
    steps: ['Tap Run.'],
    pass: 'Red \"Location permission not granted\". No prompt.',
    open: 'run',
    expect: 'Location permission not granted',
    app: app('nolocation', 'Test 0.22.0 no location', `return await host.on('location', () => {});`),
  },
];
