import { transform } from 'sucrase';
import { API_VERSION, HOSTS_WARNING, parseImport, type MiniApp, type Release } from './core.ts';
import { binarySize, decodeText, isBinary, isZip, readPackage, type Pack } from './pack.ts';

export type Inspection = { pack: Pick<Pack, 'name' | 'code'> & Partial<Pack>; summary?: string };

/** Every script must parse and every .json must be valid, so a broken package never installs. */
export function validateSources(entry: string, code: string, files: Record<string, string> = {}) {
  for (const [path, text] of [[entry, code], ...Object.entries(files)] as [string, string][]) {
    try {
      if (/\.json$/i.test(path)) JSON.parse(text);
      // Sucrase accepts the top-level await and return that mini-apps use.
      else if (/\.[jt]sx?$/i.test(path)) {
        const parse = (jsx: boolean) => transform(text, { transforms: ['typescript', 'imports', ...(jsx ? ['jsx' as const] : [])], disableESTransforms: true });
        try {
          parse(/x$/i.test(path));
        } catch (e) {
          try {
            parse(true);
          } catch {
            throw e;
          }
        }
      }
    } catch (e) {
      throw new Error(`Cannot install: ${path} has an error. ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

/** I-04: reads and validates a picked file. `summary` is set for packages, which ask before installing. */
export function inspect(name: string, bytes: Uint8Array): Inspection {
  let pack: Inspection['pack'],
    verified = false;
  if (isZip(name, bytes)) ({ pack, verified } = readPackage(bytes));
  else {
    // Checked before decoding, so other binaries get the file type message.
    if (!/\.(js|ts|json)$/i.test(name)) parseImport(name, '');
    const text = decodeText(name, bytes);
    pack = parseImport(name, text);
    // Plain scripts stay editable drafts: no validation, no prompt.
    if (!/\.json$/i.test(name)) return { pack };
    verified = JSON.parse(text).integrity !== undefined;
  }
  const files = pack.files ?? {};
  validateSources(pack.ts ? 'main.ts' : 'main.js', pack.code, files);
  const all = Object.entries(files);
  const size = all.reduce((n, [p, t]) => n + (isBinary(p) ? binarySize(t) : t.length), pack.code.length);
  return {
    pack,
    summary: [
      pack.version ? `Version ${pack.version}` : 'No version',
      `${all.length + 1} file${all.length ? 's' : ''}, ${Math.max(1, Math.round(size / 1000))} KB`,
      `Host API ${pack.sdk ?? API_VERSION}`,
      verified ? 'Checksums verified' : 'Not verified: no checksums',
      ...(pack.needs ? [`Asks for: ${pack.needs.join(', ')}. Turn on in the app’s gear.`] : []),
      'No permissions are granted.',
      HOSTS_WARNING,
    ].join('\n'),
  };
}

/** I-06: the installed app a package updates. A package's identity is its manifest "id". */
export const findInstalled = (apps: MiniApp[], pack: { packageId?: string }) => (pack.packageId ? apps.find((a) => (a.packageId ?? a.id) === pack.packageId) : undefined);

const release = ({ code, files = {}, ts, version, sdk, changelog }: Release): Release => ({ code, files, ts, version, sdk, ...(changelog && { changelog }) });

/** Replaces code only: id, data, permissions, name and organization stay. The old release is kept. */
export const updateApp = (app: MiniApp, pack: Release & { packageId?: string }): MiniApp => ({ ...app, changelog: undefined, ...release(pack), packageId: pack.packageId, previous: release(app) });

/** I-07: swaps with the kept release, so a rollback can be undone. Data is not rolled back. */
export function rollback(app: MiniApp): MiniApp {
  if (!app.previous) throw new Error('No earlier version');
  return { ...app, changelog: undefined, ...release(app.previous), previous: release(app) };
}

export const versionName = (v?: string) => v ?? 'unversioned';

export function updateSummary(app: MiniApp, pack: { version?: string }, summary: string): string {
  const granted = [
    app.storage && 'storage',
    app.secrets && 'secrets',
    app.clipboard && 'clipboard',
    app.photos && 'photos',
    app.notify && 'notifications',
    app.location && 'location',
    app.launcher && 'launcher',
    app.hosts?.length && `network (${app.hosts.join(', ')})`,
  ].filter(Boolean);
  const older = !!app.version && !!pack.version && pack.version.localeCompare(app.version, undefined, { numeric: true }) < 0;
  return [
    `${versionName(app.version)} → ${versionName(pack.version)}${older ? ' (older)' : ''}`,
    summary.replace('\nNo permissions are granted.', ''),
    `Keeps data and permissions: ${granted.join(', ') || 'none'}.`,
  ].join('\n');
}

/** How the picked version compares with the installed one. */
export function versionChange(from?: string, to?: string): 'upgrade' | 'downgrade' | 'reinstall' | 'unversioned' {
  if (!from || !to) return 'unversioned';
  const order = to.localeCompare(from, undefined, { numeric: true });
  return order > 0 ? 'upgrade' : order < 0 ? 'downgrade' : 'reinstall';
}

/** Applies a reviewed package. An update keeps identity, data and permissions; a new install gets none. */
export function installInto(apps: MiniApp[], pack: Inspection['pack'], choice: 'update' | 'new', newAppId: string): { apps: MiniApp[]; id: string } {
  const installed = findInstalled(apps, pack);
  if (choice === 'update') {
    if (!installed) throw new Error('The app to update is no longer installed');
    return { apps: apps.map((a) => (a.id === installed.id ? updateApp(a, pack) : a)), id: installed.id };
  }
  // A separate copy drops the identity, so later updates go to the original.
  const fresh = installed ? { ...pack, name: `${pack.name} copy`, packageId: undefined } : pack;
  return { apps: [...apps, { ...fresh, id: newAppId, storage: false }], id: newAppId };
}
