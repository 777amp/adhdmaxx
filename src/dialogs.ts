/** Native dialogs and VoiceOver announcements. The native side is injected by the runner. */
import { HostError } from './errors.ts';

export type Dialogs = {
  alert(title: string, message: string): Promise<void>;
  confirm(title: string, message: string, ok: string, destructive: boolean): Promise<boolean>;
  /** The chosen index, or -1 when cancelled. */
  choose(title: string, options: string[]): Promise<number>;
  prompt(title: string, message: string, value: string, secure: boolean): Promise<string | null>;
  announce(text: string): void;
};
/** Dialogs opened this soon after the last one count as back to back. */
const GAP = 1000;
export const DIALOG_CHAIN_MAX = 5;

const invalid = (why: string) => new HostError('invalid', why);
const text = (value: unknown, name: string, max: number, fallback?: string) => {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== 'string' || value.length > max || (fallback === undefined && !value)) throw invalid(`${name} must be text of at most ${max} characters`);
  return value;
};

export function createDialogs(native: Dialogs, now: () => number = Date.now) {
  let open = false,
    closed = 0,
    chain = 0;
  // A modal covers Stop, so a loop of dialogs must end by itself.
  const show = async <T>(job: () => Promise<T>): Promise<T> => {
    if (open) throw new HostError('limit', 'A dialog is already open');
    if (now() - closed > GAP) chain = 0;
    if (chain >= DIALOG_CHAIN_MAX) throw new HostError('limit', `More than ${DIALOG_CHAIN_MAX} dialogs in a row`);
    chain += 1;
    open = true;
    try {
      return await job();
    } finally {
      open = false;
      closed = now();
    }
  };
  return async (method: string, value: unknown) => {
    const o = (value ?? {}) as Record<string, unknown>;
    if (method === 'ui.announce') {
      native.announce(text(o.text, 'text', 500));
      return null;
    }
    if (method === 'ui.alert') {
      const message = text(o.message, 'message', 1000);
      const title = text(o.title, 'title', 100, '');
      await show(() => native.alert(title, message));
      return null;
    }
    if (method === 'ui.confirm') {
      const message = text(o.message, 'message', 1000);
      const title = text(o.title, 'title', 100, '');
      const ok = text(o.ok, 'ok', 40, 'OK') || 'OK';
      return show(() => native.confirm(title, message, ok, o.destructive === true));
    }
    if (method === 'ui.choose') {
      const title = text(o.title, 'title', 100);
      const options = o.options;
      if (!Array.isArray(options) || !options.length || options.length > 100 || !options.every((x) => typeof x === 'string' && x && x.length <= 100)) throw invalid('options must be 1 to 100 texts');
      const list = options as string[];
      return show(async () => list[await native.choose(title, list)] ?? null);
    }
    if (method === 'ui.prompt') {
      const title = text(o.title, 'title', 100);
      const message = text(o.message, 'message', 1000, '');
      const initial = text(o.value, 'value', 1000, '');
      return show(() => native.prompt(title, message, initial, o.secure === true));
    }
    throw new HostError('unsupported', `Unknown call: ${method}`);
  };
}
