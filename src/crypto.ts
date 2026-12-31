/** host.crypto: CryptoKit operations and PBKDF2 jobs. The native side is injected. */
import { HostError } from './errors.ts';
import { CALL_MAX } from './limits.ts';
import { native } from './folders.ts';

export type CryptoBridge = {
  crypto(op: string, args: Record<string, string>): Promise<string>;
  derive(password: string, salt: string, iterations: number, length: number): Promise<string>;
  job(id: string): Promise<Record<string, unknown>>;
  cancel(id: string): Promise<void>;
};
const MAX_DATA = CALL_MAX;
const MAX_JOBS = 4;
const MAX_ITERATIONS = 2_000_000;

const jobs = new Map<string, { app: string; done: boolean }>();

/** Cancels what a mini-app left running. */
export function releaseCrypto(bridge: CryptoBridge | null, app: string) {
  for (const [id, job] of jobs) {
    if (job.app !== app) continue;
    jobs.delete(id);
    if (!job.done) void bridge?.cancel(id).catch(() => {});
  }
}

const base64 = (value: unknown, name: string) => {
  if (typeof value !== 'string' || value.length > MAX_DATA || value.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value))
    throw new HostError('invalid', `Expected ${name} as base64 of at most ${MAX_DATA} characters`);
  return value;
};
const whole = (value: unknown, name: string, max: number) => {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > max) throw new HostError('invalid', `Expected ${name} from 1 to ${max}`);
  return value;
};

export async function cryptoCall(bridge: CryptoBridge | null, app: string, method: string, id: string, value?: unknown, signal?: AbortSignal): Promise<unknown> {
  if (!bridge) throw new HostError('unsupported', 'Crypto needs the ADHDMaxx development build');
  const args = (value ?? {}) as Record<string, unknown>;
  const op = method.slice('crypto.'.length);
  if (op === 'job' || op === 'cancel') {
    const job = jobs.get(id);
    if (job?.app !== app) throw new HostError('invalid', 'No such job');
    if (op === 'cancel') {
      await native(bridge.cancel(id));
      return null;
    }
    const status = await native(bridge.job(id));
    if (status.state !== 'running') job.done = true;
    return status;
  }
  if (op === 'derive') {
    const { password } = args;
    if (typeof password !== 'string' || !password || password.length > 1000) throw new HostError('invalid', 'Expected a password of 1 to 1000 characters');
    const salt = base64(args.salt, 'salt');
    const iterations = whole(args.iterations ?? 600_000, 'iterations', MAX_ITERATIONS);
    const length = whole(args.length ?? 32, 'length', 64);
    // Finished jobs that were never polled must not count against the limit.
    for (const [key, job] of jobs) if (job.app === app && !job.done) job.done = (await native(bridge.job(key))).state !== 'running';
    if ([...jobs.values()].filter((j) => j.app === app && !j.done).length >= MAX_JOBS) throw new HostError('limit', 'Too many jobs running');
    const job = await native(bridge.derive(password, salt, iterations, length));
    if (signal?.aborted) {
      await bridge.cancel(job).catch(() => {});
      throw new HostError('cancelled', 'Run ended');
    }
    jobs.set(job, { app, done: false });
    return job;
  }
  if (op === 'random') return native(bridge.crypto(op, { length: String(whole(args.length ?? 32, 'length', 1024)) }));
  const out: Record<string, string> = { data: base64(args.data, 'data') };
  if (op === 'hash' || op === 'hmac') {
    const algorithm = args.algorithm ?? 'sha256';
    if (algorithm !== 'sha256' && algorithm !== 'sha384' && algorithm !== 'sha512') throw new HostError('invalid', 'Algorithms: sha256, sha384, sha512');
    out.algorithm = algorithm;
  }
  if (op !== 'hash') out.key = base64(args.key, 'key');
  return native(bridge.crypto(op, out));
}
