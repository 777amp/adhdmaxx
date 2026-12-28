/** Absent in Expo Go and in IPAs older than 0.60.0; then the capability is not advertised. */
import { unavailable } from './core';
import type { CryptoBridge } from './crypto';
import { folderBridge } from './folders-native';

const module = folderBridge as unknown as CryptoBridge | null;
export const cryptoBridge = typeof module?.crypto === 'function' ? module : null;
if (!cryptoBridge) unavailable.add('crypto');
