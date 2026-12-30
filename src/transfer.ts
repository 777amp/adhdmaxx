/** S64: background downloads and uploads, one list per app, from any host. */
import { HostError } from './errors.ts';
import { hostOf } from './net.ts';

export type TransferBridge = {
  start(app: string, url: string, hosts: string[]): Promise<string | null>;
  /** Missing before the 0.70.0 IPA. */
  upload?(app: string, url: string, hosts: string[], method: string, body: string): Promise<string | null>;
  resume?(app: string, id: string): Promise<boolean>;
  list(app: string): Promise<unknown[]>;
  read(app: string, id: string): Promise<string | null>;
  remove(app: string, id: string | null): Promise<void>;
};

export async function transferCall(bridge: TransferBridge | null, app: string, method: string, key: string, value: unknown) {
  if (!bridge) throw new HostError('unsupported', 'Background downloads need the 0.66.0 IPA');
  // The native module keeps a host list per transfer; it gets the URL's own host.
  const hostsOf = (url: string) => {
    if (url.length > 2000) throw new HostError('limit', 'URL is too long');
    return [hostOf(url)];
  };
  const old = () => new HostError('unsupported', 'This needs the 0.70.0 IPA');
  if (method === 'transfer.upload') {
    const { url, method: verb = 'POST', body } = (value ?? {}) as { url?: unknown; method?: unknown; body?: unknown };
    if (typeof body !== 'string') throw new HostError('invalid', `No file: ${key}`);
    if (verb !== 'POST' && verb !== 'PUT') throw new HostError('invalid', 'Method must be POST or PUT');
    const hosts = hostsOf(String(url));
    if (!bridge.upload) throw old();
    const id = await bridge.upload(app, String(url), hosts, verb, body);
    if (!id) throw new HostError('limit', 'Upload not started (limit 5 running)');
    return id;
  }
  if (method === 'transfer.resume') {
    if (!bridge.resume) throw old();
    return bridge.resume(app, key);
  }
  if (method === 'transfer.start') {
    const url = String(value);
    const hosts = hostsOf(url);
    const id = await bridge.start(app, url, hosts);
    if (!id) throw new HostError('limit', 'Download not started (limit 5 running)');
    return id;
  }
  if (method === 'transfer.list') return bridge.list(app);
  if (method === 'transfer.read') {
    const data = await bridge.read(app, key);
    if (data === null) throw new HostError('invalid', 'No finished download under 7 MB with that id');
    return data;
  }
  if (method === 'transfer.remove') {
    await bridge.remove(app, key);
    return null;
  }
  throw new HostError('invalid', `Unknown method ${method}`);
}
