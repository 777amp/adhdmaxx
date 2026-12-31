/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.75.0';

export const NEWS = [{ icon: 'wrench', title: 'Typecheck fixed', body: 'The editor no longer calls a removed setting. Tests and agent rules fixed. No new IPA needed for this update.' }] as const;

export type Check = {
  area: string;
  /** Why this check depends on the one above it. */
  after?: string;
  /** The update may not work without this check: What’s New links to the tests. */
  vital?: boolean;
  title: string;
  steps: string[];
  pass: string;
  open?: 'run' | 'edit' | 'reference' | 'permissions' | 'settings' | 'home' | 'data';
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

export const CHECKS: Check[] = [
  { area: 'Network', title: 'SFTP files', steps: ['Needs the 0.75.0 IPA.', 'Tap Run, then enter your server address, user and password.', 'It makes and removes one test folder.'], pass: 'PASS: b.txt maxx', app: sftpApp, open: 'run', judge: passes },
  { area: 'Network', title: 'SSH command', steps: ['Needs the 0.74.0 IPA.', 'Tap Run, then enter your server address, user and password.'], pass: 'PASS: maxx', app: sshApp, open: 'run', judge: passes },
  { area: 'Network', vital: true, title: 'Streamed response', steps: ['Tap Run and wait a few seconds.'], pass: 'PASS: 5 characters, in 2 or more reads', app: streamApp, open: 'run', judge: passes },
  { area: 'Network', title: 'WebSocket echo', steps: ['Tap Run.'], pass: 'PASS: hello maxx', app: socketApp, open: 'run', judge: passes },
  { area: 'Network', title: 'Network without an allow list', steps: ['Tap Run.'], pass: 'PASS: host 200, page 200', app: openApp, open: 'run', judge: passes },
];
