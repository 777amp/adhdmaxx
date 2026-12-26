import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** A photo from the library as a small data URI, or null when cancelled. */
export async function pickImage(width: number, square = false) {
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: square, aspect: [1, 1] });
  const asset = picked.assets?.[0];
  if (!asset) return null;
  const context = ImageManipulator.manipulate(asset.uri);
  context.resize({ width: Math.min(width, asset.width) });
  const out = await (await context.renderAsync()).saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
  return `data:image/jpeg;base64,${out.base64}`;
}
