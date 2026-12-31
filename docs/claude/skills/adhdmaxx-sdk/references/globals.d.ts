/** Include this file in a mini-app project so `host` is typed without a cast. */
import type { Host } from './host';

declare global {
  /** The SDK object every mini-app and script runs with. */
  const host: Host;
}
