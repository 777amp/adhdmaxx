/** S67b: one Live Activity per app. */
import { requireOptionalNativeModule } from 'expo';
import { HostError } from './errors';

export const activityBridge = requireOptionalNativeModule<{
  show(app: string, title: string, text: string, progress: number | null): Promise<void>;
  end(app: string): Promise<void>;
}>('AdhdActivity');

export async function activityCall(app: string, method: string, value: unknown) {
  if (!activityBridge) throw new HostError('unsupported', 'Live Activities need the 0.68.0 IPA');
  if (method === 'activity.end') await activityBridge.end(app);
  else {
    const { title, text, progress } = (value ?? {}) as Record<string, unknown>;
    if (typeof title !== 'string' || !title) throw new HostError('invalid', 'A title is needed');
    const part = typeof progress === 'number' && Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : null;
    await activityBridge.show(app, title.slice(0, 80), String(text ?? '').slice(0, 200), part);
  }
  return null;
}
