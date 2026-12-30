/** N-D02: host.network. Discovery is limited to the types the app declares in NSBonjourServices (app.json). */
import { nativeError } from './bluetooth.ts';
import { HostError } from './errors.ts';

export type NetworkBridge = {
  status(): Promise<unknown>;
  discover(type: string, seconds: number): Promise<unknown[]>;
};

export const SERVICE_TYPES = [
  '_http._tcp',
  '_https._tcp',
  '_ssh._tcp',
  '_sftp-ssh._tcp',
  '_smb._tcp',
  '_ipp._tcp',
  '_ipps._tcp',
  '_printer._tcp',
  '_airplay._tcp',
  '_raop._tcp',
  '_googlecast._tcp',
  '_hap._tcp',
  '_companion-link._tcp',
  '_workstation._tcp',
] as const;

export async function networkCall(bridge: NetworkBridge | null, method: string, type: string, value?: unknown): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'Network status and discovery need the 0.71.0 IPA');
  try {
    if (method === 'network.status') return await bridge.status();
    if (method === 'network.discover') {
      const { seconds = 4 } = (value ?? {}) as { seconds?: unknown };
      if (typeof seconds !== 'number' || !(seconds >= 1 && seconds <= 15)) throw new HostError('invalid', 'seconds: 1 to 15');
      if (!(SERVICE_TYPES as readonly string[]).includes(type)) throw new HostError('invalid', `Type must be one of: ${SERVICE_TYPES.join(', ')}`);
      return await bridge.discover(type, seconds);
    }
  } catch (e) {
    throw nativeError(e);
  }
  throw new HostError('invalid', `Unknown method ${method}`);
}
