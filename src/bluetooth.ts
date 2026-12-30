/** N-D06: host.bluetooth. The native side is injected; arguments are checked here because it trusts them. */
import { HostError } from './errors.ts';

export type BluetoothBridge = {
  state(app: string): Promise<string>;
  scan(app: string, services: string[], seconds: number): Promise<unknown[]>;
  connect(app: string, id: string): Promise<unknown[]>;
  read(app: string, id: string, service: string, characteristic: string): Promise<string>;
  write(app: string, id: string, service: string, characteristic: string, data: string, response: boolean): Promise<void>;
  subscribe(app: string, id: string, service: string, characteristic: string): Promise<void>;
  changes(app: string, id: string, service: string, characteristic: string): Promise<string[]>;
  disconnect(app: string, id: string): Promise<void>;
  releaseApp(app: string): void;
};

/** A 16-bit, 32-bit or full UUID. CoreBluetooth crashes on anything else. */
const UUID = /^([0-9a-f]{4}|[0-9a-f]{8}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
/** The largest value a characteristic can hold, as base64. */
const DATA_CHARS = 684;

const uuid = (value: unknown, name: string) => {
  if (typeof value !== 'string' || !UUID.test(value)) throw new HostError('invalid', `Expected ${name} as a UUID, such as 180F`);
  return value;
};

/** Ends what a mini-app left open. */
export const releaseBluetooth = (bridge: BluetoothBridge | null, app: string) => bridge?.releaseApp(app);

export async function bluetoothCall(bridge: BluetoothBridge | null, app: string, method: string, id: string, value?: unknown): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'Bluetooth needs the 0.71.0 IPA');
  const args = (value ?? {}) as Record<string, unknown>;
  const target = () => [uuid(args.service, 'service'), uuid(args.characteristic, 'characteristic')] as const;
  try {
    switch (method) {
      case 'bluetooth.state':
        return await bridge.state(app);
      case 'bluetooth.scan': {
        const { seconds = 5, services = [] } = args;
        if (typeof seconds !== 'number' || !(seconds >= 1 && seconds <= 30)) throw new HostError('invalid', 'seconds: 1 to 30');
        if (!Array.isArray(services) || services.length > 20) throw new HostError('invalid', 'services: a list of at most 20 UUIDs');
        return await bridge.scan(
          app,
          services.map((s) => uuid(s, 'service')),
          seconds,
        );
      }
      case 'bluetooth.connect':
        return await bridge.connect(app, id);
      case 'bluetooth.read':
        return await bridge.read(app, id, ...target());
      case 'bluetooth.write': {
        const { data, response = true } = args;
        if (typeof data !== 'string' || data.length > DATA_CHARS || data.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw new HostError('invalid', 'data: base64 of at most 512 bytes');
        await bridge.write(app, id, ...target(), data, response !== false);
        return null;
      }
      case 'bluetooth.subscribe':
        await bridge.subscribe(app, id, ...target());
        return null;
      case 'bluetooth.changes':
        return await bridge.changes(app, id, ...target());
      case 'bluetooth.disconnect':
        await bridge.disconnect(app, id);
        return null;
    }
  } catch (e) {
    throw nativeError(e);
  }
  throw new HostError('invalid', `Unknown method ${method}`);
}

/** Keeps the codes scripts can act on; any other native code becomes "failed". */
export function nativeError(e: unknown): HostError {
  if (e instanceof HostError) return e;
  const { code, message } = e as { code?: unknown; message?: unknown };
  const known = code === 'invalid' || code === 'permission' || code === 'limit' || code === 'cancelled' || code === 'network' ? code : 'failed';
  return new HostError(known, String(message ?? e));
}
