import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { unavailable } from './core';
import type { GitBridge } from './git';
import type { KeyStore, SshBridge } from './ssh';

export const sshBridge = requireOptionalNativeModule<SshBridge>('AdhdSsh');
if (!sshBridge) unavailable.add('ssh');
// The same native module; builds before 0.76.0 have no git function.
export const gitBridge = typeof (sshBridge as Partial<GitBridge> | null)?.git === 'function' ? (sshBridge as unknown as GitBridge) : null;
if (!gitBridge) unavailable.add('git');

export const sshKeys: KeyStore = {
  get: (server) => AsyncStorage.getItem(`ssh-host-key:${server}`),
  set: (server, key) => AsyncStorage.setItem(`ssh-host-key:${server}`, key),
};
