/** Local notifications, scoped by app id. The native side is injected. */
import { HostError } from './errors.ts';
export type Notifier = {
  permit(): Promise<boolean>;
  schedule(id: string, content: { title: string; body: string; seconds: number }): Promise<unknown>;
  cancel(id: string): Promise<unknown>;
  /** Ids of everything pending, from all apps. */
  pending(): Promise<string[]>;
};
export const PENDING_MAX = 20;

const own = async (notifier: Notifier, app: string) => (await notifier.pending()).filter((id) => id.startsWith(`${app}:`)).map((id) => id.slice(app.length + 1));

export async function notifyCall(notifier: Notifier, app: string, method: string, name: string, value?: unknown) {
  if (method === 'notify.list') return own(notifier, app);
  if (!/^[\w-]{1,64}$/.test(name)) throw new HostError('invalid', 'Notification names use letters, digits, _ and -');
  if (method === 'notify.cancel') {
    await notifier.cancel(`${app}:${name}`);
    return null;
  }
  const { title, body = '', seconds } = (value ?? {}) as { title?: unknown; body?: unknown; seconds?: unknown };
  if (typeof title !== 'string' || !title || title.length > 200) throw new HostError('invalid', 'Title is text of 1 to 200 characters');
  if (typeof body !== 'string' || body.length > 1000) throw new HostError('invalid', 'Body is text of at most 1000 characters');
  if (typeof seconds !== 'number' || !(seconds >= 1 && seconds <= 31_536_000)) throw new HostError('invalid', 'Seconds is a number from 1 to 31536000');
  if (!(await notifier.permit())) throw new HostError('permission', 'Notifications are off. Allow them in iOS Settings (for ADHDMaxx, or for Expo Go).');
  if ((await own(notifier, app)).filter((n) => n !== name).length >= PENDING_MAX) throw new HostError('limit', `Too many pending notifications (limit ${PENDING_MAX})`);
  await notifier.schedule(`${app}:${name}`, { title, body, seconds });
  return null;
}

export async function clearNotifications(notifier: Notifier, app: string) {
  for (const name of await own(notifier, app)) await notifier.cancel(`${app}:${name}`);
}
