/** S62: one background job per app: identity, progress, checkpoint and result, kept across runs. */
import { HostError } from './errors.ts';

export type Job = {
  id: string;
  status: 'running' | 'interrupted' | 'done';
  /** 0 to 1. */
  progress: number;
  checkpoint: unknown;
  result: unknown;
  session: string;
  updated: number;
};

/** A job still marked running from an earlier launch was cut off. */
export const viewJob = (job: Job | null, session: string): Job | null => (job?.status === 'running' && job.session !== session ? { ...job, status: 'interrupted' } : job);

export const interrupted = (job: Job | null): Job | null => (job?.status === 'running' ? { ...job, status: 'interrupted' } : job);

/** The job after job.save or job.done. A finished job is replaced by a new one. */
export function nextJob(old: Job | null, method: 'job.save' | 'job.done', value: unknown, session: string, now: number): Job {
  const live = old && old.status !== 'done' ? old : null;
  const base = { id: live?.id ?? now.toString(36), session, updated: now };
  if (method === 'job.done') return { ...base, status: 'done', progress: 1, checkpoint: null, result: value ?? null };
  const { progress = live?.progress ?? 0, checkpoint = live?.checkpoint ?? null } = (value ?? {}) as { progress?: unknown; checkpoint?: unknown };
  if (typeof progress !== 'number' || !(progress >= 0 && progress <= 1)) throw new HostError('invalid', 'progress must be a number from 0 to 1');
  return { ...base, status: 'running', progress, checkpoint, result: null };
}
