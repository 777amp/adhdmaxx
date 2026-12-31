/** N-D04: host.git. Repositories are shared by all apps and live in the host's own folder. */
import { nativeError } from './bluetooth.ts';
import { HostError, type ErrorCode } from './errors.ts';

export type GitBridge = { git(request: string): Promise<string> };

/** Required string options of each operation. */
const OPS: Record<string, string[]> = {
  repos: [],
  clone: ['repo', 'url'],
  status: ['repo'],
  pull: ['repo'],
  commit: ['repo', 'message', 'name', 'email'],
  push: ['repo'],
  checkout: ['repo', 'branch'],
  log: ['repo'],
  list: ['repo'],
  read: ['repo', 'path'],
  write: ['repo', 'path'],
  remove: ['repo', 'path'],
  delete: ['repo'],
};
const CODES: Record<string, ErrorCode> = { network: 'network', size: 'limit', input: 'invalid', auth: 'permission', conflict: 'conflict' };

export async function gitCall(bridge: GitBridge | null, method: string, value: unknown): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'Git needs the 0.76.0 IPA');
  const op = method.slice('git.'.length);
  const needs = OPS[op];
  if (!needs) throw new HostError('invalid', `Unknown method ${method}`);
  const o = (value ?? {}) as Record<string, unknown>;
  for (const name of needs) {
    if (typeof o[name] !== 'string' || !o[name]) throw new HostError('invalid', `${name} is required`);
  }
  if (op === 'write' && typeof o.data !== 'string') throw new HostError('invalid', 'data is required');
  if (o.encoding !== undefined && o.encoding !== 'utf8' && o.encoding !== 'base64') throw new HostError('invalid', "encoding: 'utf8' or 'base64'");
  const { repo, url, token, username, branch, create, message, name, email, path, data, encoding, limit, timeout } = o;
  let reply: { ok: boolean; result?: unknown; error?: string; message?: string };
  try {
    reply = JSON.parse(await bridge.git(JSON.stringify({ op, repo, url, token, username, branch, create, message, name, email, path, data, encoding, limit, timeoutMs: timeout })));
  } catch (e) {
    throw nativeError(e);
  }
  if (!reply.ok) throw new HostError(CODES[String(reply.error)] ?? 'failed', String(reply.message));
  return reply.result ?? null;
}
