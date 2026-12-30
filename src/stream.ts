/** Streamed responses and WebSockets. The guest pulls; what has arrived waits here. */
import { HostError } from './errors.ts';
import { CALL_MAX, mb } from './limits.ts';
import { hostOf, open, timeoutOf, type Fetcher } from './net.ts';

/** Arrivals within this time are handed over together, so a fast source stays under the message limit. */
const BATCH_MS = 50;
const QUEUE_MAX = CALL_MAX / 2;

function channel() {
  let items: string[] = [];
  let size = 0;
  let closed = false;
  let error: HostError | undefined;
  let wake: (() => void) | undefined;
  let room: (() => void) | undefined;
  let reading = false;
  return {
    push(item: string) {
      if (closed) return;
      items.push(item);
      size += item.length;
      wake?.();
    },
    end(e?: HostError) {
      if (closed) return;
      closed = true;
      error = e;
      wake?.();
      room?.();
    },
    full: () => size >= QUEUE_MAX,
    closed: () => closed,
    /** Resolves once the reader has taken what was queued. */
    drained: () => new Promise<void>((ok) => (room = ok)),
    /** Everything queued, or null at a clean end. */
    async take(timeout: number): Promise<string[] | null> {
      if (reading) throw new HostError('invalid', 'A read is already waiting');
      reading = true;
      try {
        if (!items.length && !closed) {
          let timer: ReturnType<typeof setTimeout> | undefined;
          await new Promise<void>((ok) => {
            wake = ok;
            timer = setTimeout(ok, timeout);
          });
          clearTimeout(timer);
          wake = undefined;
          if (!items.length && !closed) throw new HostError('timeout', 'Nothing arrived in time');
        }
        if (!closed) await new Promise((ok) => setTimeout(ok, BATCH_MS));
        if (items.length) {
          const out = items;
          items = [];
          size = 0;
          room?.();
          return out;
        }
        if (error) throw error;
        return null;
      } finally {
        reading = false;
      }
    },
  };
}

export type Session = {
  read(timeout: unknown): Promise<string[] | null>;
  send?(text: unknown): void;
  close(): void;
};

export async function netStream(url: string, init: unknown, hosts: string[], fetcher: Fetcher, abort: AbortController) {
  const { res, out, timeout, stop, fail } = await open(url, init, hosts, fetcher, abort);
  // From here each read has its own wait; the request timer covered the response headers.
  stop();
  const queue = channel();
  const reader = res.body?.getReader();
  const cancel = () => {
    queue.end(new HostError('cancelled', 'Request cancelled'));
    reader?.cancel().catch(() => {});
  };
  abort.signal.addEventListener('abort', cancel, { once: true });
  const pump = async () => {
    if (!reader) return queue.push((await res.text()).slice(0, CALL_MAX));
    const decoder = new TextDecoder();
    for (let part = await reader.read(); !part.done && !queue.closed(); part = await reader.read()) {
      const text = decoder.decode(part.value!, { stream: true });
      if (text) queue.push(text);
      if (queue.full()) await queue.drained();
    }
    const rest = decoder.decode();
    if (rest) queue.push(rest);
  };
  pump().then(
    () => queue.end(),
    (e) => queue.end(fail(e)),
  );
  const session: Session = { read: (t) => queue.take(timeoutOf(t ?? timeout)), close: cancel };
  return { head: { status: res.status, ok: res.ok, headers: out }, session };
}

export type Socket = {
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onerror: ((e: { message?: string }) => void) | null;
  onclose: ((e: { code?: number; reason?: string }) => void) | null;
  send(text: string): void;
  close(): void;
};

export function netSocket(url: string, init: unknown, hosts: string[], make: (url: string) => Socket, abort: AbortController): Promise<Session> {
  // wss gets the same host rules as https.
  if (!/^wss:\/\//i.test(url)) throw new HostError('invalid', 'Only wss:// URLs are allowed');
  const host = hostOf('https://' + url.slice(6));
  if (!hosts.includes(host)) throw new HostError('permission', `Host not allowed: ${host}. Add it in the app's settings.`);
  const timeout = timeoutOf((init as { timeout?: unknown } | undefined)?.timeout);
  const socket = make(url);
  const queue = channel();
  let opened = false;
  return new Promise((ok, no) => {
    const shut = (e?: HostError) => {
      clearTimeout(timer);
      queue.end(e);
      try {
        socket.close();
      } catch {}
      if (!opened) no(e ?? new HostError('network', 'Connection closed'));
    };
    const timer = setTimeout(() => shut(new HostError('timeout', 'Connection timed out')), timeout);
    abort.signal.addEventListener('abort', () => shut(new HostError('cancelled', 'Socket closed')), { once: true });
    const session: Session = {
      read: (t) => queue.take(timeoutOf(t ?? timeout)),
      send: (text) => {
        if (typeof text !== 'string') throw new HostError('invalid', 'Send text; use JSON.stringify');
        if (queue.closed()) throw new HostError('network', 'Socket is closed');
        socket.send(text);
      },
      close: () => shut(),
    };
    socket.onopen = () => {
      opened = true;
      clearTimeout(timer);
      ok(session);
    };
    socket.onmessage = (e) => {
      if (typeof e.data !== 'string') return shut(new HostError('unsupported', 'Binary messages are not supported'));
      queue.push(e.data);
      // Nothing can slow a WebSocket sender down.
      if (queue.full()) shut(new HostError('limit', `Unread messages passed ${mb(QUEUE_MAX)}`));
    };
    socket.onerror = (e) => shut(new HostError('network', e.message || 'Connection failed'));
    socket.onclose = () => shut();
  });
}
