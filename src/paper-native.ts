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

/** Older builds delete the files under an open preview, so the preview checks wait for this. */
export const previewAvailable = paperBridge?.previewVersion?.() === 2;
