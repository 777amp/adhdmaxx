/** S67a: Spotlight lists only apps whose Allow links switch is on. */
import { requireOptionalNativeModule } from 'expo';
import type { MiniApp } from './core';
import { incoming, parseLink, runLink } from './links';

type Native = {
  take(): string | null;
  index(apps: { id: string; name: string }[]): Promise<void>;
  addListener(event: 'onOpen', next: () => void): { remove(): void };
};

const native = requireOptionalNativeModule<Native>('AdhdSpotlight');

export const indexApps = (apps: readonly MiniApp[]) => {
  native?.index(apps.filter((a) => a.links && !a.disabled).map(({ id, name }) => ({ id, name }))).catch((e) => console.warn('spotlight', e));
};

/** A tapped result goes through the same confirmation as a link. */
export function listenSpotlight() {
  if (!native) return () => {};
  const open = () => {
    const id = native.take();
    const request = id ? parseLink(runLink(id)) : null;
    if (request) incoming.put(request);
  };
  const sub = native.addListener('onOpen', open);
  open();
  return () => sub.remove();
}
