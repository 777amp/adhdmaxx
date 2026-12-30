/** N-D03: host.ssh. One command per connection; server keys are remembered on first use. */
import { nativeError } from './bluetooth.ts';
import { HostError, type ErrorCode } from './errors.ts';

export type SshBridge = { run(request: string): Promise<string> };
export type KeyStore = { get(server: string): Promise<string | null>; set(server: string, key: string): Promise<void> };

const CODES: Record<string, ErrorCode> = { network: 'network', timeout: 'timeout', size: 'limit', input: 'invalid', key: 'invalid', auth: 'permission' };

export async function sshCall(bridge: SshBridge | null, keys: KeyStore, method: string, value: unknown): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'SSH needs the 0.74.0 IPA');
  if (method !== 'ssh.exec') throw new HostError('invalid', `Unknown method ${method}`);
  const o = (value ?? {}) as Record<string, unknown>;
  for (const name of ['host', 'username', 'command']) {
    if (typeof o[name] !== 'string' || !o[name]) throw new HostError('invalid', `${name} is required`);
  }
  const port = o.port ?? 22;
  if (!Number.isInteger(port) || (port as number) < 1 || (port as number) > 65535) throw new HostError('invalid', 'port: 1 to 65535');
  const server = `${(o.host as string).toLowerCase()}:${port}`;
  const known = o.acceptNewHostKey === true ? null : await keys.get(server);
  const request = {
    host: o.host,
    port,
    username: o.username,
    command: o.command,
    password: o.password,
    privateKey: o.privateKey,
    passphrase: o.passphrase,
    timeoutMs: o.timeout,
    hostKey: known ?? undefined,
  };
  let reply: Record<string, unknown>;
  try {
    reply = JSON.parse(await bridge.run(JSON.stringify(request)));
  } catch (e) {
    throw nativeError(e);
  }
  if (!reply.ok) {
    const hint = reply.error === 'hostKey' ? '. If you changed the server, pass acceptNewHostKey: true' : '';
    throw new HostError(CODES[String(reply.error)] ?? 'failed', `${reply.message}${hint}`);
  }
  // Remembered only after a successful login and command.
  if (!known) await keys.set(server, String(reply.hostKey));
  return { stdout: reply.stdout, stderr: reply.stderr, code: reply.code, hostKey: reply.hostKey };
}
