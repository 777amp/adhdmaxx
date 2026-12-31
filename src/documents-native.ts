import { requireOptionalNativeModule } from 'expo';
import type { WorkspaceIO } from './documents';

const native = requireOptionalNativeModule<{ workspace?: WorkspaceIO }>('AdhdFolders');
export const disk: WorkspaceIO | undefined = native?.workspace?.bind(native);
let location: Promise<string> | undefined;
export const databaseDirectory = () => {
  if (!disk) return undefined;
  location ??= disk('db', '', '', {})
    .then((result) => {
      if (!result.path) throw Error('Private database directory unavailable');
      return result.path;
    })
    .catch((error) => {
      location = undefined;
      throw error;
    });
  return location;
};
