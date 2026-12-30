import { requireOptionalNativeModule } from 'expo';
import type { BluetoothBridge } from './bluetooth';
import { unavailable } from './core';

export const bluetoothBridge = requireOptionalNativeModule<BluetoothBridge>('AdhdBluetooth');
if (!bluetoothBridge) unavailable.add('bluetooth');
