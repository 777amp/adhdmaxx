/** N-D03: host.ssh. One command or SFTP operation per connection; server keys are remembered on first use. */
import { nativeError } from './bluetooth.ts';
import { HostError, type ErrorCode } from './errors.ts';

export type SshBridge = { run(request: string): Promise<string> };
export type KeyStore = { get(server: string): Promise<string | null>; set(server: string, key: string): Promise<void> };

/** Required string options of each operation, besides host and username. */
const OPS: Record<string, string[]> = { exec: ['command'], list: ['path'], read: ['path'], write: ['path'], mkdir: ['path'], rename: ['path', 'to'], remove: ['path'] };
const CODES: Record<string, ErrorCode> = { network: 'network', timeout: 'timeout', size: 'limit', input: 'invalid', sftp: 'failed', key: 'invalid', auth: 'permission' };

export async function sshCall(bridge: SshBridge | null, keys: KeyStore, method: string, value: unknown): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'SSH needs the 0.74.0 IPA');
  const op = method.slice('ssh.'.length);
  const needs = OPS[op];
  if (!needs) throw new HostError('invalid', `Unknown method ${method}`);
  const o = (value ?? {}) as Record<string, unknown>;
  for (const name of ['host', 'username', ...needs]) {
    if (typeof o[name] !== 'string' || !o[name]) throw new HostError('invalid', `${name} is required`);
  }
  if (op === 'write' && typeof o.data !== 'string') throw new HostError('invalid', 'data is required');
  if (o.encoding !== undefined && o.encoding !== 'utf8' && o.encoding !== 'base64') throw new HostError('invalid', "encoding: 'utf8' or 'base64'");
  const port = o.port ?? 22;
  if (!Number.isInteger(port) || (port as number) < 1 || (port as number) > 65535) throw new HostError('invalid', 'port: 1 to 65535');
  const server = `${(o.host as string).toLowerCase()}:${port}`;
  const known = o.acceptNewHostKey === true ? null : await keys.get(server);
  const request = {
    host: o.host,
    port,
    username: o.username,
    op: op === 'exec' ? undefined : op,
    command: o.command,
    path: o.path,
    to: o.to,
    data: o.data,
    encoding: o.encoding,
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
    // The 0.74.0 core ignores op and asks for a command.
    if (op !== 'exec' && String(reply.message).startsWith('missing field `command`')) throw new HostError('unsupported', 'SFTP needs the 0.75.0 IPA');
    const hint = reply.error === 'hostKey' ? '. If you changed the server, pass acceptNewHostKey: true' : '';
    throw new HostError(CODES[String(reply.error)] ?? 'failed', `${reply.message}${hint}`);
  }
  // Remembered only after a successful login and command.
  if (!known) await keys.set(server, String(reply.hostKey));
  if (op === 'exec') return { stdout: reply.stdout, stderr: reply.stderr, code: reply.code, hostKey: reply.hostKey };
  if (op === 'list') return reply.entries;
  return op === 'read' ? reply.data : null;
}
