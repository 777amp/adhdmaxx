import { requireOptionalNativeModule } from 'expo';
import { unavailable } from './core';
import type { TransferBridge } from './transfer';

export const transferBridge = requireOptionalNativeModule<TransferBridge>('AdhdTransfer');
if (!transferBridge) unavailable.add('transfer');
