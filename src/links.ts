/** S67a: the only links the app accepts. Anyone can send one, so everything in it is untrusted. */
export const LINK_INPUT_MAX = 2000;

export type LinkRequest = { id: string; input: string | null };

const RUN = /^adhdmaxx:\/\/run\/([A-Za-z0-9._-]{1,80})(?:\?input=([^&#]*))?$/;

const SHARE = /^adhdmaxx:\/\/share\?text=([^&#]*)$/;

/** S67 test: `adhdmaxx://share?text=` from the share extension. Any app can send it, so it is only ever shown. */
export function parseShare(url: unknown): string | null {
  if (typeof url !== 'string' || url.length > LINK_INPUT_MAX * 12) return null;
  const found = SHARE.exec(url);
  if (!found?.[1]) return null;
  try {
    const text = decodeURIComponent(found[1]);
    return text.length > LINK_INPUT_MAX ? null : text;
  } catch {
    return null;
  }
}

/** S67: a text file another app sent with Share or Open in. iOS copies it into Documents/Inbox; nothing else is read. */
export const parseOpened = (url: unknown): string | null => (typeof url === 'string' && /^file:\/\/\/(?:[^?#]*\/)?Documents\/Inbox\/[^/?#]+$/.test(url) && !/(\.|%2e){2}|%2f/i.test(url) ? url : null);

export const runLink = (id: string) => `adhdmaxx://run/${id}`;

/** `adhdmaxx://run/<id>`, optionally with `?input=<percent-encoded text>`. Anything else is null. */
export function parseLink(url: unknown): LinkRequest | null {
  if (typeof url !== 'string' || url.length > LINK_INPUT_MAX * 12) return null;
  const found = RUN.exec(url);
  if (!found) return null;
  if (found[2] === undefined) return { id: found[1]!, input: null };
  try {
    const input = decodeURIComponent(found[2]);
    return input.length > LINK_INPUT_MAX ? null : { id: found[1]!, input };
  } catch {
    return null;
  }
}

/** The app a link may run: its own switch must be on. */
export const linkTarget = <T extends { id: string; links?: boolean; disabled?: boolean }>(apps: readonly T[], id: string) => apps.find((a) => a.id === id && a.links && !a.disabled);

/** The last accepted link, waiting for the root layout. Memory only. */
export type Incoming = LinkRequest | { shared: string } | { file: string };
let waiting: Incoming | null = null;
let listener: (() => void) | null = null;
export const incoming = {
  put(request: Incoming) {
    waiting = request;
    listener?.();
  },
  take(): Incoming | null {
    const request = waiting;
    waiting = null;
    return request;
  },
  listen(next: () => void) {
    listener = next;
    return () => {
      if (listener === next) listener = null;
    };
  },
};
