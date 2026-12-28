import { HostError } from './errors.ts';
import { findTarget } from './run-sdk.ts';

/** The contract of one script run, whoever started it. */
export type Status = 'ok' | 'error' | 'cancelled' | 'timeout';
export type Outcome = { status: Status; result: unknown; error: string | null; logs: string[]; ms: number };

export const LOG_MAX = 100;
/** Bounded while the script runs, not only when it ends. */
export const keepLog = (logs: string[], line: string) => {
  if (logs.push(line) > LOG_MAX) logs.shift();
};
/** A call made by a script that has since ended must not start. */
export const orphaned = (chain: string[], parent: string, running: { has(key: string): boolean }) => chain.length > 1 && !running.has(parent);

export const outcome = (status: Status, ms: number, logs: string[], result: unknown = null, error: string | null = null): Outcome => ({ status, result, error, logs: logs.slice(-LOG_MAX), ms });

const WORDS: Record<Status, string> = { ok: 'Finished', error: 'Failed', cancelled: 'Cancelled', timeout: 'Timed out' };
export const exitLine = (status: Status, ms: number) => `${WORDS[status]} in ${ms} ms`;

export const DEPTH = 3;
export const OPEN_MAX = 4;
export const RUN_MAX = 20;
export const TIMEOUT = 10_000;
export const TIMEOUT_MAX = 30_000;

export function callOptions(value: unknown): { input: unknown; timeout: number } {
  const { input = null, timeout = TIMEOUT } = (value ?? {}) as { input?: unknown; timeout?: unknown };
  if (!Number.isInteger(timeout) || (timeout as number) < 100 || (timeout as number) > TIMEOUT_MAX) throw new HostError('invalid', `timeout: 100 to ${TIMEOUT_MAX} ms`);
  return { input, timeout: timeout as number };
}

/** The script a call names, if it may start. `chain` is every mini-app from the screen down to the caller. */
export function admit<T extends { id: string; name: string; kind?: string; disabled?: boolean }>(apps: T[], name: string, chain: string[], open: number, started: number): T {
  // '' keeps the caller in the search, so calling yourself is reported as recursion.
  const target = findTarget(apps, name, '');
  if (target.kind !== 'script') throw new HostError('unsupported', `${target.name} is not a script`);
  if (chain.includes(target.id)) throw new HostError('limit', `Recursive call to ${target.name}`);
  if (chain.length > DEPTH) throw new HostError('limit', `Scripts can call ${DEPTH} deep at most`);
  if (open >= OPEN_MAX) throw new HostError('limit', `${OPEN_MAX} scripts are already running`);
  if (started >= RUN_MAX) throw new HostError('limit', `A run can start ${RUN_MAX} scripts at most`);
  return target;
}

/** What a called script cannot do: it has no screen, and nothing may prompt for it. */
export const headless = (method: string) => (/^(ui|events|photos|share)\.|^(permissions\.request|run\.open)$/.test(method) ? 'Not available in a called script' : null);
