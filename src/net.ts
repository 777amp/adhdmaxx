/** HTTPS requests made by the host for a guest, only to hosts the user listed. */
export const NET_TIMEOUT = 8000;
const BODY_MAX = 80_000;
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];

/** Lower-case host of an https URL. No user info, backslashes or spaces, so the host cannot be disguised. */
export function hostOf(url: string): string {
  const host = /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*)(?::\d+)?(?:[/?#][^\s\\]*)?$/i.exec(url)?.[1];
  if (!host) throw new Error('Only https:// URLs are allowed');
  return host.toLowerCase();
}

export const parseHosts = (text: string) =>
  [...new Set(text.split(',').map((h) => h.trim().toLowerCase()).filter((h) => /^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(h)))].slice(0, 10);

type Reply = { status: number; ok: boolean; url: string; headers: { forEach(f: (v: string, k: string) => void): void }; text(): Promise<string> };
export type Fetcher = (url: string, init: { method: string; headers: Record<string, string>; body?: string; credentials: 'omit'; signal: AbortSignal }) => Promise<Reply>;

export async function netFetch(url: string, init: unknown, hosts: string[], fetcher: Fetcher, abort: AbortController) {
  const allow = (target: string) => {
    const host = hostOf(target);
    if (!hosts.includes(host)) throw new Error(`Host not allowed: ${host}. Add it in the app's settings.`);
  };
  allow(url);
  const { method = 'GET', headers = {}, body } = (init ?? {}) as { method?: unknown; headers?: unknown; body?: unknown };
  const verb = String(method).toUpperCase();
  if (!METHODS.includes(verb)) throw new Error(`Method not allowed: ${verb}`);
  if (typeof headers !== 'object' || !headers || Object.values(headers).some((v) => typeof v !== 'string')) throw new Error('Headers must be text');
  if (body !== undefined && typeof body !== 'string') throw new Error('Body must be text; use JSON.stringify');
  let late = false;
  const timer = setTimeout(() => { late = true; abort.abort(); }, NET_TIMEOUT);
  try {
    const res = await fetcher(url, { method: verb, headers: headers as Record<string, string>, body, credentials: 'omit', signal: abort.signal });
    if (res.url) allow(res.url);
    const text = await res.text();
    if (text.length > BODY_MAX) throw new Error('Response is too large (limit 80 KB)');
    const out: Record<string, string> = {};
    res.headers.forEach((v, k) => { out[k] = v; });
    return { status: res.status, ok: res.ok, headers: out, text };
  } catch (e) {
    throw late ? new Error('Request timed out') : e;
  } finally {
    clearTimeout(timer);
  }
}
