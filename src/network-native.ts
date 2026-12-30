import { requireOptionalNativeModule } from 'expo';
import { unavailable } from './core';
import type { NetworkBridge } from './network';

export const networkBridge = requireOptionalNativeModule<NetworkBridge>('AdhdNetwork');
if (!networkBridge) unavailable.add('network');
