/** Package limits (P-L01, P-L02). Provisional until measured on device. Bytes unless named otherwise. */
export const ZIP_MAX = 10_000_000;
export const UNPACKED_MAX = 25_000_000;
export const FILE_COUNT_MAX = 1000;
/** One file added from the editor. */
export const ASSET_MAX = 10_000_000;
/** A .js, .ts or .json script import, or a main source replaced in the editor (characters). */
export const IMPORT_MAX = 5_000_000;
export const NPM_MAX = 30_000_000;
export const NPM_FILES_MAX = 500;

export const mb = (n: number) => `${n / 1_000_000} MB`;
