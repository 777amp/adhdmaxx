import { transform } from 'sucrase';

/** Strips types and turns import/export into require. No type checking; line numbers are preserved. */
export function compile(code: string, files: Record<string, string> = {}, ts = false) {
  const strip = (source: string, path: string) => {
    try {
      return transform(source, { transforms: ['typescript', 'imports'], disableESTransforms: true, production: true }).code;
    } catch (e) {
      throw new Error(`${path}: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  return {
    code: ts ? strip(code, 'main.ts') : code,
    files: Object.fromEntries(Object.entries(files).map(([p, t]) => [p, /\.ts$/i.test(p) ? strip(t, p) : t])),
  };
}
