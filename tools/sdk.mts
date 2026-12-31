/** S70: builds the standalone SDK from the authoritative contracts. `npm run sdk`. */
/// <reference types="node" />
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, zipSync } from 'fflate';
import { API_VERSION, CAPABILITIES } from '../src/core.ts';

const ROOT = 'skills/adhdmaxx-sdk';
const read = (path: string) => readFileSync(path, 'utf8');

/** Generated files, by path inside the skill. SKILL.md and the other guides are written by hand. */
export function distribution(): Record<string, string> {
  const capabilities = Object.fromEntries(Object.entries(CAPABILITIES).map(([name, c]) => [name, { version: c.version, permission: c.permission }]));
  return {
    'references/host.d.ts': read('sdk/host.d.ts'),
    'references/globals.d.ts': read('sdk/globals.d.ts'),
    'references/modules.d.ts': read('sdk/modules.d.ts'),
    'references/manifest.schema.json': read('sdk/manifest.schema.json'),
    'references/host-api.md': read('docs/SDK.md'),
    'references/compatibility.json': `${JSON.stringify({ hostApi: API_VERSION, capabilities }, null, 2)}\n`,
    ...Object.fromEntries(
      readdirSync('examples')
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => [`references/examples/${f}`, read(`examples/${f}`)]),
    ),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(distribution())) {
    mkdirSync(dirname(`${ROOT}/${name}`), { recursive: true });
    writeFileSync(`${ROOT}/${name}`, text);
  }
  const all = readdirSync(ROOT, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => `${e.parentPath}/${e.name}`)
    .sort();
  const entries = Object.fromEntries(all.map((p) => [p.slice('skills/'.length), strToU8(read(p))]));
  writeFileSync('adhdmaxx-sdk-skill.zip', zipSync(entries, { mtime: new Date(2000, 0, 1) }));
}
