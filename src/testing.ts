/** Device checks for this patch, shown in Settings > Testing and once after each update. Only this patch's checks: replace them every time, [] if none. */
import type { MiniApp } from './core';
import type { Mark, Run } from './report';
import type { Workspace } from './workspaces';

export const RELEASE = '0.71.2';

export const NEWS = [{ icon: 'wrench', title: 'Bluetooth connect test', body: 'Picking a device now connects to it. No new IPA needed.' }] as const;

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
const radio = (id: string, name: string, code: string): MiniApp => ({ id, name, storage: false, devMode: true, bluetooth: true, lan: true, code });

const scanApp = radio(
  'test-ble-scan',
  'Maxx Bluetooth scan',
  `const state = await host.bluetooth.state();
if (state !== 'on') return 'FAILED: Bluetooth is ' + state;
const found = await host.bluetooth.scan({ seconds: 6 });
const names = found.filter(d => d.name).slice(0, 5).map(d => d.name).join(', ');
return (found.length ? 'PASS' : 'FAILED') + ': found ' + found.length + ' devices. ' + names;`,
);
const connectApp = radio(
  'test-ble-connect',
  'Maxx Bluetooth connect',
  `const found = (await host.bluetooth.scan({ seconds: 8 })).sort((a, b) => !a.name - !b.name);
if (!found.length) return 'FAILED: no device found';
const names = found.map((d, i) => ((i + 1) + '. ' + (d.name || 'No name ' + d.id.slice(0, 4)).slice(0, 70) + ' (' + d.rssi + ' dBm)'));
const choice = await host.ui.choose('Connect to', names);
if (choice === null) return 'FAILED: nothing chosen';
const device = found[names.indexOf(choice)];
const services = await host.bluetooth.connect(device.id);
let read = 'nothing readable';
for (const s of services) {
  const c = s.characteristics.find(c => c.read);
  if (!c) continue;
  try { read = c.uuid + ' = ' + await host.bluetooth.read(device.id, s.uuid, c.uuid); break; }
  catch (e) { read = c.uuid + ' refused: ' + e.message; }
}
await host.bluetooth.disconnect(device.id);
return 'PASS: ' + (device.name || 'No name') + ', ' + services.length + ' services, ' + read;`,
);
const statusApp = radio(
  'test-net-status',
  'Maxx Network status',
  `const n = await host.network.status();
return (n.online ? 'PASS' : 'FAILED') + ': ' + n.type + (n.expensive ? ', expensive' : '') + (n.constrained ? ', low data' : '');`,
);
const findDevicesApp = radio(
  'test-net-discover',
  'Maxx Network discovery',
  `const found = [];
for (const type of ['_airplay._tcp', '_ipp._tcp', '_smb._tcp', '_http._tcp', '_companion-link._tcp']) {
  for (const s of await host.network.discover(type, { seconds: 3 })) found.push(type + ' ' + s.name + (s.host ? ' ' + s.host + ':' + s.port : ''));
}
return (found.length ? 'PASS' : 'FAILED') + ': ' + found.length + ' found. ' + found.slice(0, 6).join('; ');`,
);

const findApp: MiniApp = { id: 'test-find', name: 'Maxx Findme', storage: false, devMode: true, links: true, code: `host.ui.render({ type: 'text', value: 'GOT ' + (host.run.input ?? 'nothing') });` };

export const CHECKS: Check[] = [
  {
    area: 'Bluetooth',
    vital: true,
    title: 'Scan for Bluetooth devices',
    steps: ['Turn Bluetooth on and keep a Bluetooth device nearby (watch, TV, earbuds in pairing mode).', 'Tap Run. Tap Allow if iOS asks.'],
    pass: 'PASS: found 1 or more devices',
    app: scanApp,
    open: 'run',
    judge: passes,
  },
  {
    area: 'Bluetooth',
    title: 'Connect and read from a device',
    after: 'Needs the scan to pass, and a device that accepts connections: a fitness band, heart-rate strap, smart bulb, or a second phone running the free LightBlue app with a virtual device.',
    steps: ['Tap Run and wait about 8 seconds for the list.', 'Scroll to your device and pick it. Named devices come first; a higher signal (-40 beats -80) is closer.'],
    pass: 'PASS with the device name and its services',
    app: connectApp,
    open: 'run',
    judge: passes,
  },
  { area: 'Network', title: 'Connection type', steps: ['Tap Run.'], pass: 'PASS: wifi or cellular', app: statusApp, open: 'run', judge: passes },
  {
    area: 'Network',
    title: 'Find devices on Wi-Fi',
    steps: ['Join a Wi-Fi network with a Mac, Apple TV, printer or HomePod on it.', 'Tap Run and allow Local Network.', 'If it finds nothing the first time, tap Run again.'],
    pass: 'PASS: 1 or more found',
    app: findDevicesApp,
    open: 'run',
    judge: passes,
  },
  {
    area: 'Share',
    vital: true,
    title: 'Share a text file to ADHDMaxx',
    steps: ['In Files, hold maxx.txt, tap Share, then ADHDMaxx.', 'Tap Send to Maxx Findme.'],
    pass: 'GOT hello',
    app: findApp,
    open: 'home',
  },
];
