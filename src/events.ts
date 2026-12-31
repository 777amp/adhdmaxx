/** Guest event subscriptions. One native source per name, all released when the run ends. */
import { HostError } from './errors.ts';
export const EVENTS = ['appstate', 'theme', 'location', 'notification'] as const;
export type EventName = (typeof EVENTS)[number];
type Stop = () => void;
export type Sources = Record<EventName, (emit: (data: unknown) => void) => Stop | Promise<Stop>>;
type Entry = { ready?: Promise<void>; stop?: Stop };

export function createEvents(sources: Sources, emit: (name: EventName, data: unknown) => void) {
  const open = new Map<EventName, Entry>();
  const check = (name: string) => {
    if (!(EVENTS as readonly string[]).includes(name)) throw new HostError('invalid', `Events: ${EVENTS.join(', ')}`);
    return name as EventName;
  };
  const off = (name: EventName) => {
    const entry = open.get(name);
    open.delete(name);
    entry?.stop?.();
  };
  return {
    async on(raw: string) {
      const name = check(raw);
      let entry = open.get(name);
      if (!entry) {
        const next: Entry = {};
        open.set(name, next);
        next.ready = Promise.resolve()
          .then(() =>
            sources[name]((data) => {
              if (open.get(name) === next) emit(name, data);
            }),
          )
          // Closed while starting (Stop, leave): release at once.
          .then(
            (stop) => {
              if (open.get(name) === next) next.stop = stop;
              else stop();
            },
            (e) => {
              if (open.get(name) === next) open.delete(name);
              throw e;
            },
          );
        entry = next;
      }
      await entry.ready;
      return null;
    },
    off(raw: string) {
      off(check(raw));
      return null;
    },
    clear() {
      for (const name of [...open.keys()]) {
        try {
          off(name);
        } catch {
          /* One failed teardown must not strand the remaining sources. */
        }
      }
    },
  };
}
