/** HTTP requests made by the host for a guest. Any host; the page has no CORS limit here. */
import { HostError } from './errors.ts';
import { CALL_MAX, mb } from './limits.ts';
export const NET_TIMEOUT = 8000;
const TIMEOUT_MAX = 120_000;
const BODY_MAX = CALL_MAX;
// Stops a streamed download early; UTF-8 needs at most 3 bytes per counted character.
const BYTES_MAX = BODY_MAX * 3;
const REDIRECTS = 5;
/** Requests one run may have open together. */
export const NET_OPEN_MAX = 8;
const TOO_LARGE = `Response is too large (limit ${mb(CALL_MAX)})`;
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];

/** Lower-case host of an http or https URL. No user info, backslashes or spaces, so the host cannot be disguised. */
export function hostOf(url: string): string {
  const host = /^https?:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::\d+)?(?:[/?#][^\s\\]*)?$/i.exec(url)?.[1];
  if (!host) throw new HostError('invalid', 'Only http:// and https:// URLs are allowed');
  return host.toLowerCase();
}

export const parseHosts = (text: string) =>
  [
    ...new Set(
      text
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter((h) => /^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(h)),
    ),
  ].slice(0, 10);

type Reply = {
  status: number;
  ok: boolean;
  url: string;
  headers: { forEach(f: (v: string, k: string) => void): void };
  text(): Promise<string>;
  body?: { getReader(): { read(): Promise<{ done: boolean; value?: Uint8Array }>; cancel(): Promise<unknown>; releaseLock?(): void } } | null;
};
export type Fetcher = (url: string, init: { method: string; headers: Record<string, string>; body?: string; credentials: 'omit'; redirect: 'manual'; signal: AbortSignal }) => Promise<Reply>;

const headersOf = (res: Reply) => {
  const out: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    out[k.toLowerCase()] = v;
  });
  return out;
};

function discard(res: Reply) {
  const reader = res.body?.getReader();
  if (reader)
    void reader
      .cancel()
      .catch(() => {})
      .finally(() => reader.releaseLock?.());
}

async function bodyOf(res: Reply) {
  const reader = res.body?.getReader();
  if (!reader) return res.text();
  try {
    const decoder = new TextDecoder();
    let text = '';
    let size = 0;
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value!.byteLength;
      if (size <= BYTES_MAX) text += decoder.decode(part.value!, { stream: true });
      if (size > BYTES_MAX || text.length > BODY_MAX) {
        reader.cancel().catch(() => {});
        throw new HostError('limit', TOO_LARGE);
      }
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock?.();
  }
}

type Opened = { res: Reply; out: Record<string, string>; method: string; timeout: number; stop(): void; fail(e: unknown): HostError };

/** Validates and sends one request, following redirects itself. The timer runs until stop(). */
export async function open(url: string, init: unknown, fetcher: Fetcher, abort: AbortController): Promise<Opened> {
  hostOf(url);
  const { method = 'GET', headers = {}, body, timeout: given, redirect = 'follow' } = (init ?? {}) as { method?: unknown; headers?: unknown; body?: unknown; timeout?: unknown; redirect?: unknown };
  const timeout = timeoutOf(given);
  if (redirect !== 'follow' && redirect !== 'manual' && redirect !== 'error') throw new HostError('invalid', "Redirect is 'follow', 'manual' or 'error'");
  const verb = String(method).toUpperCase();
  if (!METHODS.includes(verb)) throw new HostError('invalid', `Method not allowed: ${verb}`);
  if (typeof headers !== 'object' || !headers || Object.values(headers).some((v) => typeof v !== 'string')) throw new HostError('invalid', 'Headers must be text');
  if (body !== undefined && typeof body !== 'string') throw new HostError('invalid', 'Body must be text; use JSON.stringify');
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    abort.abort();
  }, timeout);
  const stop = () => clearTimeout(timer);
  const fail = (e: unknown) => {
    if (late) return new HostError('timeout', 'Request timed out');
    if (abort.signal.aborted) return new HostError('cancelled', 'Request cancelled');
    if (e instanceof HostError) return e;
    return new HostError('network', e instanceof Error ? e.message : String(e));
  };
  try {
    let target = url,
      method = verb,
      sent = body,
      head = headers as Record<string, string>;
    // Redirects are followed here, so credentials are not carried to another host.
    for (let hop = 0; ; hop++) {
      const res = await fetcher(target, { method, headers: head, body: sent, credentials: 'omit', redirect: 'manual', signal: abort.signal });
      if (abort.signal.aborted) {
        discard(res);
        throw fail(null);
      }
      if (res.url) hostOf(res.url);
      const out = headersOf(res);
      const moved = [301, 302, 303, 307, 308].includes(res.status) || res.status === 0;
      if (moved && (redirect !== 'manual' || res.status === 0)) discard(res);
      if (moved && redirect === 'error') throw new Error("Redirected, and redirect is 'error'");
      // 'manual' hands the 3xx back; nothing is sent to its target.
      if (moved && (redirect === 'follow' || res.status === 0)) {
        if (!out.location || hop >= REDIRECTS) throw new Error('Redirect could not be followed');
        const next = new URL(out.location, target).href;
        const drop: string[] = hostOf(next) === hostOf(target) && !(target.startsWith('https:') && next.startsWith('http:')) ? [] : ['authorization', 'cookie', 'proxy-authorization'];
        if ((res.status === 303 && method !== 'HEAD') || (res.status < 303 && method === 'POST')) {
          method = 'GET';
          sent = undefined;
          drop.push('content-type', 'content-length');
        }
        head = Object.fromEntries(Object.entries(head).filter(([k]) => !drop.includes(k.toLowerCase())));
        target = next;
        continue;
      }
      return { res, out, method, timeout, stop, fail };
    }
  } catch (e) {
    stop();
    throw fail(e);
  }
}

export function timeoutOf(given: unknown = NET_TIMEOUT): number {
  if (typeof given !== 'number' || !(given >= 1000 && given <= TIMEOUT_MAX)) throw new HostError('invalid', `Timeout is 1000 to ${TIMEOUT_MAX} milliseconds`);
  return given;
}

export async function netFetch(url: string, init: unknown, fetcher: Fetcher, abort: AbortController) {
  const { res, out, method, stop, fail } = await open(url, init, fetcher, abort);
  try {
    // HEAD reports the size of a body it does not send.
    if (method !== 'HEAD' && Number(out['content-length']) > BYTES_MAX) {
      discard(res);
      throw new HostError('limit', TOO_LARGE);
    }
    const text = await bodyOf(res);
    if (abort.signal.aborted) throw fail(null);
    if (text.length > BODY_MAX) throw new HostError('limit', TOO_LARGE);
    return { status: res.status, ok: res.ok, headers: out, text };
  } catch (e) {
    throw fail(e);
  } finally {
    stop();
  }
}
