import { transform } from 'sucrase';
import { mb, NPM_FILES_MAX, NPM_MAX } from './limits.ts';
import { SDK_MODULES } from './sdk-modules.ts';

export const CDN = 'https://esm.sh';
const PINS: Record<string, string> = { react: '19.2.0', 'react-dom': '19.2.0', three: '0.180.0' };
const REQUIRE = /\brequire\(\s*(["'])([^"'\n]+)\1\s*\)/g;
// Comments and quoted text are matched first, so a require() inside them is skipped.
const APP_REQUIRE = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|\brequire\(\s*(["'])([^"'\n]+)\1\s*\)|(["'])(?:\\.|(?!\3)[^\\\n])*\3|`(?:\\.|[^\\`])*`/g;
export type Packages = { mods: Record<string, string>; alias: Record<string, string> };

export function urlFor(spec: string) {
  const [, name = spec, version, sub = ''] = /^((?:@[^/]+\/)?[^/@]+)(?:@([^/]+))?(\/.*)?$/.exec(spec) ?? [];
  const v = version ?? PINS[name];
  return `${CDN}/${name}${v ? `@${v}` : ''}${sub}?external=react,react-dom,three&target=es2022`;
}

/** Downloads every npm package the compiled app requires, as CommonJS. */
export async function collect(code: string, files: Record<string, string>, get: (url: string) => Promise<string>): Promise<Packages> {
  const mods: Packages['mods'] = {},
    alias: Packages['alias'] = {};
  let total = 0;
  const local = (s: string) =>
    /^(\.|\/|[a-z]+:)/i.test(s) ||
    Object.hasOwn(SDK_MODULES, s) ||
    ['', '.js', '.ts', '.jsx', '.tsx', '.json'].some((x) => Object.hasOwn(files, s + x)) ||
    ['.js', '.ts', '.jsx', '.tsx'].some((x) => Object.hasOwn(files, `${s}/index${x}`));
  const bare = async (source: string) => {
    for (const [, , spec = ''] of source.matchAll(APP_REQUIRE)) {
      if (!spec || local(spec) || Object.hasOwn(alias, spec)) continue;
      alias[spec] = urlFor(spec);
      await add(alias[spec]!);
    }
  };
  const add = async (url: string): Promise<void> => {
    if (Object.hasOwn(mods, url)) return;
    if (!url.startsWith(`${CDN}/`)) throw new Error(`Blocked import: ${url}`);
    if (Object.keys(mods).length >= NPM_FILES_MAX) throw new Error('Too many package files');
    mods[url] = '';
    const source = await get(url);
    total += source.length;
    if (total > NPM_MAX) throw new Error(`Packages are too large (limit ${mb(NPM_MAX)})`);
    const next: string[] = [];
    mods[url] = transform(source, { transforms: ['imports'], disableESTransforms: true, production: true }).code.replace(REQUIRE, (all, _q, spec: string) => {
      if (!/^(\.|\/|https:)/.test(spec)) return all;
      const to = new URL(spec, url).href;
      next.push(to);
      return `require(${JSON.stringify(to)})`;
    });
    for (const to of next) await add(to);
    await bare(mods[url]!);
  };
  for (const source of [
    code,
    ...Object.entries(files)
      .filter(([p]) => /\.[jt]sx?$/i.test(p))
      .map(([, t]) => t),
  ])
    await bare(source);
  return { mods, alias };
}
