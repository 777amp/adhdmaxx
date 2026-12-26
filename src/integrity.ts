import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

export const hashOf = (bytes: Uint8Array) => bytesToHex(sha256(bytes));
export const checksums = (files: Record<string, Uint8Array>) => Object.fromEntries(Object.entries(files).map(([path, bytes]) => [path, hashOf(bytes)]));

/** I-11: detects damaged or edited packages, not who made them. False when the package has no checksums. */
export function verify(expected: unknown, files: Record<string, Uint8Array>): boolean {
  if (expected === undefined) return false;
  const fail = (why: string) => new Error(`Integrity check failed: ${why}. Export it again, or remove "integrity" from the manifest if you edited it on purpose.`);
  if (!expected || typeof expected !== 'object' || Array.isArray(expected)) throw fail('bad checksum list');
  const list = expected as Record<string, unknown>;
  for (const [path, bytes] of Object.entries(files)) {
    if (!Object.hasOwn(list, path)) throw fail(`unlisted file ${path}`);
    if (list[path] !== hashOf(bytes)) throw fail(`${path} changed`);
  }
  const missing = Object.keys(list).find((path) => !Object.hasOwn(files, path));
  if (missing !== undefined) throw fail(`${missing} is missing`);
  return true;
}
