import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { unavailable } from './core';
import type { KeyStore, SshBridge } from './ssh';

export const sshBridge = requireOptionalNativeModule<SshBridge>('AdhdSsh');
if (!sshBridge) unavailable.add('ssh');

export const sshKeys: KeyStore = {
  get: (server) => AsyncStorage.getItem(`ssh-host-key:${server}`),
  set: (server, key) => AsyncStorage.setItem(`ssh-host-key:${server}`, key),
};
