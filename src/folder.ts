import { Directory, File } from 'expo-file-system';
import { strToU8, strFromU8, unzipSync, zipSync } from 'fflate';
import type { MiniApp } from './core';
import { FILE_COUNT_MAX, UNPACKED_MAX } from './limits';
import { parseZip, zipApp } from './pack';
import { readCapped } from './read-capped';

/** Writes the app as editable files into a folder chosen in Files. */
export async function saveToFolder(app: MiniApp) {
  const dir = await Directory.pickDirectoryAsync();
  for (const [path, bytes] of Object.entries(unzipSync(zipApp({ ...app, packageId: app.packageId ?? app.id })))) {
    const file = new File(dir, ...path.split('/'));
    file.create({ intermediates: true, overwrite: true });
    file.write(bytes);
  }
}

/** Reads a folder with a manifest.json back as a package. */
export async function loadFromFolder() {
  const files: Record<string, Uint8Array> = {};
  let total = 0;
  const walk = async (dir: Directory, prefix: string) => {
    for (const item of dir.list()) {
      if (item.name.startsWith('.')) continue;
      if (item instanceof Directory) await walk(item, `${prefix}${item.name}/`);
      else {
        if (Object.keys(files).length >= FILE_COUNT_MAX + 2) throw new Error('Folder is too large');
        const bytes = await readCapped(item, UNPACKED_MAX - total, 'Folder is too large');
        total += bytes.length;
        files[prefix + item.name] = bytes;
      }
    }
  };
  await walk(await Directory.pickDirectoryAsync(), '');
  if (!files['manifest.json']) throw new Error('That folder has no manifest.json. Use Save to folder first.');
  // Edited files no longer match the exported checksums.
  const { integrity, ...manifest } = JSON.parse(strFromU8(files['manifest.json']));
  files['manifest.json'] = strToU8(JSON.stringify(manifest));
  return parseZip(zipSync(files));
}
