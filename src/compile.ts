import { transform } from 'sucrase';

const JSX = /<\/[A-Za-z][\w.]*>|<\/>|\/>/;
// At the start of a line, or after `;` or `}` on the same line.
export const MODULE = /^\s*(import|export)\b|[;}][ \t]*(export[ \t]*([{*]|(default|const|let|var|function|class|async)\b)|import[ \t]*([{*"']|[\w$]+[ \t]+from\b))/m;

// import() cannot load packaged files natively, so it is compiled too.
const DYNAMIC = /(?<![.\w$])import\s*\(/;

/** One file to plain CommonJS. Types and JSX are removed; line numbers are preserved. */
export function strip(source: string, path: string, ts = /\.tsx?$/i.test(path)) {
  const jsx = /\.[jt]sx$/i.test(path) || (/(^|\/)main\.[jt]s$/i.test(path) && JSX.test(source));
  if (!ts && !jsx && !MODULE.test(source) && !DYNAMIC.test(source)) return source;
  const run = (withJsx: boolean) =>
    transform(source, {
      transforms: ['imports', ...(ts ? ['typescript' as const] : []), ...(withJsx ? ['jsx' as const] : [])],
      jsxRuntime: 'automatic',
      disableESTransforms: true,
      production: true,
    }).code;
  try {
    try {
      return run(jsx);
    } catch (e) {
      if (!jsx || !ts) throw e;
      return run(false);
    }
  } catch (e) {
    throw new Error(`${path}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

export function compile(code: string, files: Record<string, string> = {}, ts = false) {
  return {
    code: strip(code, ts ? 'main.ts' : 'main.js', ts),
    files: Object.fromEntries(Object.entries(files).map(([p, t]) => [p, /\.([jt]sx|ts|js)$/i.test(p) ? strip(t, p) : t])),
  };
}
