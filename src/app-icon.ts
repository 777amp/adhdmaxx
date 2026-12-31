/** Home screen icon choice. Null in a build without the native module. */
import { requireOptionalNativeModule } from 'expo';

/** Names match the expo-alternate-app-icons entries in app.json; null is the original icon. */
export const APP_ICONS: [string | null, string][] = [
  [null, 'Original'],
  ['Paper', 'Paper'],
  ['Terminal', 'Terminal'],
  ['Amber', 'Amber'],
  ['Indigo', 'Indigo'],
];

type Icons = { getAppIconName(): string | null; setAlternateAppIcon(name: string | null): Promise<unknown> };
export const appIcons = requireOptionalNativeModule<Icons>('ExpoAlternateAppIcons');
