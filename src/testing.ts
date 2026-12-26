/** Device checks for this patch, shown in Settings > Testing. Replace the list in every patch. */
type Grant = { clipboard?: boolean };
const app = (id: string, name: string, code: string, grant: Grant = {}) => ({ id: `test-${id}`, name, code, storage: false, ...grant });

export type Check = { title: string; steps: string[]; open: 'run' | 'edit'; app: ReturnType<typeof app>; expect: string };

export const CHECKS: Check[] = [
  {
    title: '1. Clipboard',
    steps: ['Tap Run.', 'Pass: "Result: adhd-clip". Pasting in Notes also gives adhd-clip.'],
    open: 'run',
    expect: 'adhd-clip',
    app: app('clip', 'Test 0.20.0 clipboard', `await host.clipboard.write('adhd-clip');
return await host.clipboard.read();`, { clipboard: true }),
  },
  {
    title: '2. Clipboard off',
    steps: ['Tap Run.', 'Pass: red "Clipboard permission not granted".'],
    open: 'run',
    expect: 'Clipboard permission not granted',
    app: app('noclip', 'Test 0.20.0 no clipboard', 'return await host.clipboard.read();'),
  },
  {
    title: '3. Share',
    steps: ['Tap Run: the share sheet opens.', 'Wait 15 seconds, then swipe it closed.', 'Pass: "Result: closed", not Stopped.'],
    open: 'run',
    expect: 'closed',
    app: app('share', 'Test 0.20.0 share', `await host.share('Hello from ADHDMaxx');
return 'closed';`),
  },
  {
    title: '4. Haptics',
    steps: ['Settings > Sounds & Haptics > System Haptics must be on.', 'Tap Run.', 'Pass: three taps you can feel, then "Result: buzzed".'],
    open: 'run',
    expect: 'buzzed',
    app: app('haptic', 'Test 0.20.0 haptics', `for (const type of ['light', 'heavy', 'success']) {
  await host.haptics(type);
  await new Promise((done) => setTimeout(done, 500));
}
return 'buzzed';`),
  },
  {
    title: '5. Device info',
    steps: ['Tap Run.', 'Pass: "Result: ios" followed by your iOS version.'],
    open: 'run',
    expect: 'ios 1.0',
    app: app('device', 'Test 0.20.0 device', `const device = await host.device();
return device.os + ' ' + device.version;`),
  },
];
