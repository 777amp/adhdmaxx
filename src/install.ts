import { transform } from 'sucrase';
import { API_VERSION, parseImport } from './core.ts';
import { binarySize, decodeText, isBinary, isZip, readPackage, type Pack } from './pack.ts';

export type Inspection = { pack: Pick<Pack, 'name' | 'code'> & Partial<Pack>; summary?: string };

/** Every script must parse and every .json must be valid, so a broken package never installs. */
export function validateSources(entry: string, code: string, files: Record<string, string> = {}) {
  for (const [path, text] of [[entry, code], ...Object.entries(files)] as [string, string][]) {
    try {
      if (/\.json$/i.test(path)) JSON.parse(text);
      // Sucrase accepts the top-level await and return that mini-apps use.
      else if (/\.(js|ts)$/i.test(path)) transform(text, { transforms: ['typescript', 'imports'], disableESTransforms: true });
    } catch (e) {
      throw new Error(`Cannot install: ${path} has an error. ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

/** I-04: reads and validates a picked file. `summary` is set for packages, which ask before installing. */
export function inspect(name: string, bytes: Uint8Array): Inspection {
  let pack: Inspection['pack'], verified = false;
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
  return { pack, summary: [
    pack.version ? `Version ${pack.version}` : 'No version',
    `${all.length + 1} file${all.length ? 's' : ''}, ${Math.max(1, Math.round(size / 1000))} KB`,
    `Host API ${pack.sdk ?? API_VERSION}`,
    verified ? 'Checksums verified' : 'Not verified: no checksums',
    'No permissions are granted.',
  ].join('\n') };
}
