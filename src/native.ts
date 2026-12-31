/** The device calls behind host.* that need native modules. */
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Appearance, Dimensions, Platform, Share } from 'react-native';
import type { Native } from './device';
import { HostError } from './errors';
import { currentLocation } from './system';

export const native: Native = {
  location: currentLocation,
  readClipboard: () => Clipboard.getStringAsync(),
  writeClipboard: (text) => Clipboard.setStringAsync(text),
  share: async (message) => (await Share.share({ message })).action === Share.sharedAction,
  shareFile: async (name, text) => {
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    file.write(text);
    try {
      return (await Share.share({ url: file.uri })).action === Share.sharedAction;
    } finally {
      file.delete();
    }
  },
  info: () => {
    const { width, height, fontScale } = Dimensions.get('window');
    return {
      os: Platform.OS,
      version: String(Platform.Version),
      width,
      height,
      fontScale,
      theme: Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
      locale: Intl.DateTimeFormat().resolvedOptions().locale,
      app: Constants.expoConfig?.version ?? '',
    };
  },
  haptic: (type) => {
    if (type === 'selection') return Haptics.selectionAsync();
    if (type === 'success' || type === 'warning' || type === 'error') {
      const kind = { success: Haptics.NotificationFeedbackType.Success, warning: Haptics.NotificationFeedbackType.Warning, error: Haptics.NotificationFeedbackType.Error };
      return Haptics.notificationAsync(kind[type]);
    }
    const style = { light: Haptics.ImpactFeedbackStyle.Light, medium: Haptics.ImpactFeedbackStyle.Medium, heavy: Haptics.ImpactFeedbackStyle.Heavy };
    return Haptics.impactAsync(style[type]);
  },
  photo: async (source) => {
    if (source === 'take' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      throw new HostError('permission', 'Camera access is off. Allow it in iOS Settings (for ADHDMaxx, or for Expo Go).');
    }
    const picked = await (source === 'take' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'] });
    const asset = picked.assets?.[0];
    if (picked.canceled || !asset) return null;
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > 1024) context.resize(asset.width >= asset.height ? { width: 1024 } : { height: 1024 });
    const out = await (await context.renderAsync()).saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
    return { uri: `data:image/jpeg;base64,${out.base64}`, width: out.width, height: out.height };
  },
};
