import { unavailable } from './core';
import { folderBridge } from './folders-native';
import type { PaperBridge } from './paper';
const module = folderBridge as unknown as PaperBridge | null;
export const paperBridge = typeof module?.processDocument === 'function' && typeof module.cancelDocument === 'function' ? module : null;
if (!paperBridge) {
  unavailable.add('pdf');
  unavailable.add('quickLook');
}

export const imageAvailable = typeof paperBridge?.imageVersion === 'function' && paperBridge.imageVersion() === 1;
if (!imageAvailable) unavailable.add('image');
