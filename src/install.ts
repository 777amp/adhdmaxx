import { transform } from 'sucrase';
import { API_VERSION, parseImport, type MiniApp, type Release } from './core.ts';
import { binarySize, decodeText, isBinary, isZip, readPackage, type Pack } from './pack.ts';
import { dropped, grantKeys, withGrants } from './permissions.ts';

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
      ...(verified ? ['Checksums verified'] : []),
    ].join('\n'),
  };
}

/** I-06: the installed app a package updates. A package's identity is its manifest "id". */
export const findInstalled = (apps: MiniApp[], pack: { packageId?: string }) => (pack.packageId ? apps.find((a) => (a.packageId ?? a.id) === pack.packageId) : undefined);

const release = ({ code, files = {}, ts, version, sdk, requires, changelog, needs, kind }: Release): Release => ({
  kind,
  code,
  files,
  ts,
  version,
  sdk,
  requires,
  needs: needs ?? [],
  ...(changelog && { changelog }),
});

const without = (app: MiniApp, gone: string[]) =>
  gone.length
    ? withGrants(
        app,
        grantKeys(app).filter((k) => !gone.includes(k)),
      )
    : app;

/** Replaces code: id, data, name and organization stay. Grants the release no longer asks for are removed. The old release is kept. */
export const updateApp = (app: MiniApp, pack: Release & { packageId?: string }): MiniApp =>
  without({ ...app, changelog: undefined, ...release(pack), packageId: pack.packageId, previous: release(app) }, dropped(app.needs, pack.needs));

/** I-07: swaps with the kept release, so a rollback can be undone. Data is not rolled back. */
export function rollback(app: MiniApp): MiniApp {
  if (!app.previous) throw new Error('No earlier version');
  // A release kept before 0.54.0 has no `needs` record, so nothing is taken from it.
  const gone = app.previous.needs ? dropped(app.needs, app.previous.needs) : [];
  return without({ ...app, changelog: undefined, ...release(app.previous), previous: release(app) }, gone);
}

/** Every data cleanup is tried; the app is forgotten only when all of them worked, so a failure can be retried. */
export async function uninstall(cleanups: (() => Promise<unknown>)[], forget: () => Promise<unknown>) {
  const done = await Promise.allSettled(cleanups.map(async (job) => job()));
  const failed = done.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
  await forget();
}

export const versionName = (v?: string) => v ?? 'unversioned';

export function updateSummary(app: MiniApp, pack: { version?: string }, summary: string): string {
  const older = !!app.version && !!pack.version && pack.version.localeCompare(app.version, undefined, { numeric: true }) < 0;
  return [`${versionName(app.version)} → ${versionName(pack.version)}${older ? ' (older)' : ''}`, summary, 'Keeps data.'].join('\n');
}

/** The switches on the install sheet: what the package asks for plus what the installed app still holds. */
export function permissionReview(installed: MiniApp | undefined, pack: { needs?: string[] }) {
  const removed = dropped(installed?.needs, pack.needs);
  const allowed = installed ? grantKeys(installed).filter((k) => !removed.includes(k)) : [];
  const asked = [...new Set([...(pack.needs ?? []), ...allowed])];
  return { asked, allowed, removed, added: installed ? dropped(pack.needs, installed.needs).filter((n) => !allowed.includes(n)) : [] };
}

/** How the picked version compares with the installed one. */
export function versionChange(from?: string, to?: string): 'upgrade' | 'downgrade' | 'reinstall' | 'unversioned' {
  if (!from || !to) return 'unversioned';
  const order = to.localeCompare(from, undefined, { numeric: true });
  return order > 0 ? 'upgrade' : order < 0 ? 'downgrade' : 'reinstall';
}

/** Applies a reviewed package. `allowed` is what the user switched on; without it an update keeps its grants and a new install gets none. */
export function installInto(apps: MiniApp[], pack: Inspection['pack'], choice: 'update' | 'new', newAppId: string, allowed?: string[]): { apps: MiniApp[]; id: string } {
  const installed = findInstalled(apps, pack);
  if (choice === 'update') {
    if (!installed) throw new Error('The app to update is no longer installed');
    const next = updateApp(installed, pack);
    return { apps: apps.map((a) => (a.id === installed.id ? (allowed ? withGrants(next, allowed) : next) : a)), id: installed.id };
  }
  // A separate copy drops the identity, so later updates go to the original.
  const fresh = installed ? { ...pack, name: `${pack.name} copy`, packageId: undefined } : pack;
  return { apps: [...apps, withGrants({ ...fresh, id: newAppId, storage: false }, allowed ?? [])], id: newAppId };
}
