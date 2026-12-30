/** Clipboard, share sheet, device facts and haptics. The native side is injected by the runner. */
import { HostError } from './errors.ts';
import { CALL_MAX } from './limits.ts';
export const HAPTICS = ['light', 'medium', 'heavy', 'success', 'warning', 'error', 'selection'] as const;
export type Haptic = (typeof HAPTICS)[number];
export type Native = {
  readClipboard(): Promise<string>;
  writeClipboard(text: string): Promise<unknown>;
  /** Resolves false when the sheet is dismissed. */
  share(text: string): Promise<boolean>;
  shareFile(name: string, text: string): Promise<boolean>;
  info(): Record<string, string | number | boolean>;
  haptic(type: Haptic): Promise<unknown>;
  location(): Promise<{ latitude: number; longitude: number; accuracy: number | null }>;
  /** A JPEG data URL, or null when cancelled. */
  photo(source: 'pick' | 'take'): Promise<{ uri: string; width: number; height: number } | null>;
};
const MAX = CALL_MAX;

const text = (value: unknown) => {
  if (typeof value !== 'string' || !value || value.length > MAX) throw new HostError('invalid', `Expected text of 1 to ${MAX} characters`);
  return value;
};

export async function deviceCall(native: Native, method: string, key: string, value?: unknown) {
  if (method === 'clipboard.read') return (await native.readClipboard()).slice(0, MAX);
  if (method === 'clipboard.write') {
    await native.writeClipboard(text(value));
    return null;
  }
  if (method === 'share.text') return native.share(text(value));
  if (method === 'share.file') {
    if (typeof value !== 'string') throw new HostError('invalid', `No file: ${key}`);
    return native.shareFile(key.slice(key.lastIndexOf('/') + 1), value);
  }
  if (method === 'location.get') return native.location();
  if (method === 'device.info') return native.info();
  if (method === 'photos.pick' || method === 'photos.take') {
    const photo = await native.photo(method === 'photos.pick' ? 'pick' : 'take');
    if (photo && photo.uri.length > 2_000_000) throw new HostError('limit', 'Photo is too large');
    return photo;
  }
  if (!(HAPTICS as readonly string[]).includes(key)) throw new HostError('invalid', `Haptic types: ${HAPTICS.join(', ')}`);
  await native.haptic(key as Haptic);
  return null;
}
