/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.80.1';

/** Must equal RELEASE: a test fails until NEWS is rewritten for a new version. */
export const NEWS_RELEASE = '0.80.1';

export const NEWS = [
  { icon: 'line.3.horizontal', title: 'Drag handles', body: 'Reorderable lists now show a handle, so dragging moves the row instead of scrolling. No new IPA needed.' },
  { icon: 'app', title: 'Choose your app icon', body: 'Settings > App icon has four new colours. Needs a new IPA.' },
  { icon: 'exclamationmark.triangle', title: 'Old IPA is now flagged', body: 'Checks that need a newer IPA say so instead of running. The Delete check now shows that it worked.' },
  { icon: 'bolt', title: 'Scripts run in the background', body: 'Shortcuts can run an allowed script without opening the app. Needs the 0.79.0 IPA. The test now adds its script for you.' },
  { icon: 'chart.bar', title: 'Charts, menus and MCP', body: 'Mini-apps can draw charts, reorder rows, use native menus and sliders, and call remote MCP tools.' },
  { icon: 'arrow.triangle.branch', title: 'Git', body: 'Mini-apps can clone, commit and push over HTTPS. Needs the 0.76.0 IPA.' },
] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  /** Native part the installed IPA must have; without it the check is blocked. */
  native?: 'expo-ui' | 'background' | 'app-icon';
  open?: 'add' | 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
  app?: MiniApp;
  apps?: MiniApp[];
  workspace?: Workspace;
  saves?: { file: string; text: string | Uint8Array }[];
  expect?: string;
  /** A URL to copy and open from another app. */
  link?: string;
  /** Pass or fail from the recorded runs, oldest first; undefined while another run is needed. */
  judge?: (runs: Run[]) => Mark | undefined;
};

const passes = (runs: Run[]): Mark | undefined => (runs.at(-1)!.output.startsWith('PASS') ? 'pass' : 'fail');
const online = (id: string, name: string, code: string): MiniApp => ({ id, name, storage: false, devMode: true, code });

const streamApp = online(
  'test-net-stream',
  'Maxx Stream',
  `const s = await host.stream('https://httpbin.org/drip?numbytes=5&duration=3&delay=0', { timeout: 20000 });
let text = '', reads = 0;
for (let part = await s.read(); part !== null; part = await s.read()) { text += part; reads++; }
return (s.ok && text.length === 5 ? 'PASS' : 'FAILED') + ': ' + text.length + ' characters in ' + reads + ' reads';`,
);
const socketApp = online(
  'test-net-socket',
  'Maxx WebSocket',
  `const s = await host.socket('wss://ws.postman-echo.com/raw', { timeout: 20000 });
await s.send('hello maxx');
const got = await s.receive();
await s.close();
return (got && got.includes('hello maxx') ? 'PASS' : 'FAILED') + ': ' + got;`,
);
const openApp = online(
  'test-net-open',
  'Maxx Open network',
  `const viaHost = (await host.fetch('https://example.com', { timeout: 20000 })).status;
let viaPage;
try { viaPage = (await fetch('https://httpbin.org/get')).status; } catch (e) { viaPage = e.message; }
return (viaHost === 200 && viaPage === 200 ? 'PASS' : 'FAILED') + ': host ' + viaHost + ', page ' + viaPage;`,
);

const sshApp: MiniApp = {
  ...online(
    'test-ssh',
    'Maxx SSH',
    `const ask = async (label, secure) => { const v = await host.ui.prompt(label, { secure }); if (!v) throw new Error('Cancelled'); return v; };
const r = await host.ssh.exec({ host: await ask('SSH server address'), username: await ask('User name'), password: await ask('Password', true), command: 'echo maxx' });
return (r.code === 0 && r.stdout.trim() === 'maxx' ? 'PASS' : 'FAILED') + ': ' + r.stdout.trim();`,
  ),
};

const sftpApp: MiniApp = {
  ...online(
    'test-sftp',
    'Maxx SFTP',
    `const ask = async (label, secure) => { const v = await host.ui.prompt(label, { secure }); if (!v) throw new Error('Cancelled'); return v; };
const login = { host: await ask('SSH server address'), username: await ask('User name'), password: await ask('Password', true) };
const dir = 'maxx-test-' + Date.now();
await host.ssh.mkdir({ ...login, path: dir });
await host.ssh.write({ ...login, path: dir + '/a.txt', data: 'maxx' });
await host.ssh.rename({ ...login, path: dir + '/a.txt', to: dir + '/b.txt' });
const names = (await host.ssh.list({ ...login, path: dir })).map((e) => e.name).join();
const text = await host.ssh.read({ ...login, path: dir + '/b.txt' });
await host.ssh.remove({ ...login, path: dir + '/b.txt' });
await host.ssh.remove({ ...login, path: dir });
return (names === 'b.txt' && text === 'maxx' ? 'PASS' : 'FAILED') + ': ' + names + ' ' + text;`,
  ),
};

const gitApp: MiniApp = {
  ...online(
    'test-git',
    'Maxx Git',
    `const repo = 'maxx-test-' + Date.now();
await host.git.clone({ repo, url: 'https://github.com/octocat/Hello-World.git' });
await host.git.write({ repo, path: 'maxx.txt', data: 'maxx' });
await host.git.commit({ repo, message: 'maxx', name: 'maxx', email: 'maxx@example.com' });
const [last] = await host.git.log({ repo, limit: 1 });
await host.git.delete({ repo });
return (last.message === 'maxx' ? 'PASS' : 'FAILED') + ': ' + last.message;`,
  ),
};

const gitPushApp: MiniApp = {
  ...online(
    'test-git-push',
    'Maxx Git push',
    `const ask = async (label, secure) => { const v = await host.ui.prompt(label, { secure }); if (!v) throw new Error('Cancelled'); return v; };
const repo = 'maxx-push-' + Date.now();
const url = await ask('HTTPS URL of a test repository');
const token = await ask('Access token', true);
await host.git.clone({ repo, url, token });
await host.git.checkout({ repo, branch: repo, create: true });
await host.git.write({ repo, path: 'maxx.txt', data: 'maxx' });
await host.git.commit({ repo, message: 'maxx', name: 'maxx', email: 'maxx@example.com' });
const sent = await host.git.push({ repo, token });
await host.git.delete({ repo });
return (sent.branch === repo ? 'PASS' : 'FAILED') + ': pushed';`,
  ),
};

/** The finished script: adding it also allows it in Shortcuts, so there is nothing to write. */
const headlessApp: MiniApp = { ...online('test-headless', 'Maxx Background', `return 'PASS ' + host.run.input;`), kind: 'script', shortcuts: true };

const chartApp = online(
  'test-native-chart',
  'Maxx Charts',
  `await host.ui.mount({ order: ['One', 'Two', 'Three'], deleted: false }, (s, set) => ({ type: 'column', children: [
  { type: 'chart', title: 'Bars', data: [{ x: 'Mon', y: 3 }, { x: 'Tue', y: 7 }, { x: 'Wed', y: 5 }] },
  { type: 'chart', kind: 'pie', title: 'Pie', data: [{ x: 'A', y: 1 }, { x: 'B', y: 2 }] },
  { type: 'reorder', items: s.order, onChange: (order) => set({ order }) },
  { type: 'text', value: 'Order: ' + s.order.join(', ') },
  { type: 'menu', style: 'sheet', title: 'Delete', items: [{ title: 'Delete it', destructive: true, onPress: () => set({ deleted: true }) }] },
  { type: 'text', value: s.deleted ? 'Deleted: yes' : 'Deleted: no' },
] }));`,
);

const mcpApp = online(
  'test-mcp',
  'Maxx MCP',
  `const url = await host.ui.prompt('MCP server URL');
if (!url) throw new Error('Cancelled');
const token = await host.ui.prompt('Token, or leave empty', { secure: true });
const tools = await host.mcp.tools({ url, token: token || undefined });
return (tools.length ? 'PASS' : 'FAILED') + ': ' + tools.length + ' tools';`,
);

const menuApp = online(
  'test-native-ui',
  'Maxx Menus',
  `await host.ui.mount({ said: 'nothing yet', level: 0.5 }, (s, set) => ({ type: 'column', children: [
  { type: 'text', value: 'Chose: ' + s.said },
  { type: 'menu', title: 'Menu', items: [{ title: 'Copy', icon: 'doc.on.doc', onPress: () => set({ said: 'copy' }) }, { title: 'Delete', icon: 'trash', destructive: true, onPress: () => set({ said: 'delete' }) }] },
  { type: 'contextMenu', items: [{ title: 'Pin', icon: 'pin', onPress: () => set({ said: 'pin' }) }], children: [{ type: 'text', value: 'Long press this line', style: 'headline' }] },
  { type: 'slider', title: 'Level', value: s.level, onChange: (level) => set({ level }) },
  { type: 'progress', title: 'Same level', value: s.level },
] }));`,
);

export const CHECKS: Check[] = [
  { area: 'Settings', title: 'App icon', native: 'app-icon', steps: ['Open Settings, tap App icon and pick Terminal.', 'Go to the home screen and look, then pick Original again.'], pass: 'The home screen icon changes both times', open: 'settings' },
  { area: 'Shortcuts', title: 'Script in background', native: 'background', steps: ['Needs the 0.79.0 IPA.', 'Tap Add script.', 'In Shortcuts add Run Script in Background, pick Maxx Background, set Input to maxx, add Show Result.', 'Swipe ADHDMaxx away, then run the shortcut.'], pass: 'Shortcuts shows PASS maxx and ADHDMaxx does not open', app: headlessApp, open: 'add' },
  { area: 'Native UI', title: 'Charts and reorder', native: 'expo-ui', steps: ['Needs the 0.77.0 IPA.', 'Tap Run. Drag the ≡ handle beside Three above One.', 'Tap Delete, then Delete it in the sheet. The line below must change to Deleted: yes.'], pass: 'Both charts draw and the Order line follows the drag', app: chartApp, open: 'run' },
  { area: 'Network', title: 'MCP tools', steps: ['Tap Run, then enter a remote MCP server URL and its token.'], pass: 'PASS: and the number of tools', app: mcpApp, open: 'run', judge: passes },
  { area: 'Native UI', title: 'Menus and slider', native: 'expo-ui', steps: ['Needs the 0.77.0 IPA.', 'Tap Run. Choose from Menu, then long press the line and choose Pin.', 'Drag the slider and let go.'], pass: 'Menus open at the button or line, the text shows each choice, and the bar follows the slider', app: menuApp, open: 'run' },
  { area: 'Network', title: 'Git clone and commit', steps: ['Needs the 0.76.0 IPA.', 'Tap Run and wait.'], pass: 'PASS: maxx', app: gitApp, open: 'run', judge: passes },
  { area: 'Network', title: 'Git push', steps: ['Needs the 0.76.0 IPA.', 'Tap Run, then enter a test repository URL and a token that can write to it.', 'It leaves one maxx-push branch there.'], pass: 'PASS: pushed', app: gitPushApp, open: 'run', judge: passes },
  { area: 'Network', title: 'SFTP files', steps: ['Needs the 0.75.0 IPA.', 'Tap Run, then enter your server address, user and password.', 'It makes and removes one test folder.'], pass: 'PASS: b.txt maxx', app: sftpApp, open: 'run', judge: passes },
  { area: 'Network', title: 'SSH command', steps: ['Needs the 0.74.0 IPA.', 'Tap Run, then enter your server address, user and password.'], pass: 'PASS: maxx', app: sshApp, open: 'run', judge: passes },
  { area: 'Network', vital: true, title: 'Streamed response', steps: ['Tap Run and wait a few seconds.'], pass: 'PASS: 5 characters, in 2 or more reads', app: streamApp, open: 'run', judge: passes },
  { area: 'Network', title: 'WebSocket echo', steps: ['Tap Run.'], pass: 'PASS: hello maxx', app: socketApp, open: 'run', judge: passes },
  { area: 'Network', title: 'Network without an allow list', steps: ['Tap Run.'], pass: 'PASS: host 200, page 200', app: openApp, open: 'run', judge: passes },
];
