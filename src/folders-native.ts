/** Absent in Expo Go and in IPAs older than 0.57.0; then the capability is not advertised. */
import { requireOptionalNativeModule } from 'expo';
import { unavailable } from './core';
import type { FolderBridge } from './folders';

export const folderBridge = requireOptionalNativeModule<FolderBridge>('AdhdFolders');
if (!folderBridge) unavailable.add('folders');
