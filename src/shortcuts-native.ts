/** Absent in Expo Go and in IPAs older than 0.61.0. */
import { requireOptionalNativeModule } from 'expo';
import type { MiniApp } from './core';
import { shortcutScripts } from './shortcuts';

type Request = { token: string; id: string; input?: string };
type Shortcuts = {
  setScripts(scripts: { id: string; name: string }[]): void;
  take(): Request | null;
  finish(token: string, output: string | null, error: string | null): void;
  addListener(event: 'onRequest' | 'onCancel', listener: (e: { token: string }) => void): { remove(): void };
};

export const shortcuts = requireOptionalNativeModule<Shortcuts>('AdhdShortcuts');
export const publishScripts = (apps: readonly MiniApp[]) => shortcuts?.setScripts(shortcutScripts(apps));
