/** S70: builds the standalone SDK Claude plugin from the authoritative contracts. `npm run sdk`. */
/// <reference types="node" />
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, zipSync } from 'fflate';
import { API_VERSION, CAPABILITIES } from '../src/core.ts';

const SKILL = 'docs/claude/skills/adhdmaxx-sdk';
const PLUGIN = 'docs/claude';
const ZIP = `${PLUGIN}/adhdmaxx-sdk.zip`;
const LLMS = `${PLUGIN}/llms-full.txt`;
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

/** Files of the plugin tree, relative to the plugin root, in sorted order. */
function pluginFiles(): string[] {
  return readdirSync(PLUGIN, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => `${e.parentPath}/${e.name}`.slice(PLUGIN.length + 1))
    .filter((p) => p !== 'llms-full.txt' && !p.endsWith('.zip'))
    .sort();
}

/** A generated full-text index of the plugin, in the llms-full.txt layout. */
function llmsFull(files: string[]): string {
  const text: string[] = [];
  const binary: string[] = [];
  for (const p of files) {
    const bytes = strToU8(read(`${PLUGIN}/${p}`));
    (bytes.includes(0) ? binary : text).push(p);
  }
  const header = `# adhdmaxx-sdk (llms-full.txt)\n\n> Generated from adhdmaxx-sdk.zip (${text.length} text files${binary.length ? `; ${binary.length} binary files omitted` : ''}).\n\n---\n\n`;
  const sections = files.filter((p) => text.includes(p)).map((p) => `## File: ${p}\n\n${read(`${PLUGIN}/${p}`).replace(/\n+$/, '\n')}\n---\n\n`);
  return header + sections.join('');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, text] of Object.entries(distribution())) {
    mkdirSync(dirname(`${SKILL}/${name}`), { recursive: true });
    writeFileSync(`${SKILL}/${name}`, text);
  }
  // The plugin manifest version follows the app release; never hand-edit it.
  const pkg = JSON.parse(read('package.json')) as { version: string };
  const manifest = `{
  "name": "adhdmaxx-sdk",
  "version": "${pkg.version}",
  "description": "ADHDMaxx mini-app SDK: build, edit, debug, review and package mini-apps and headless scripts against Host API v1, with the full host API reference, public types, manifest schema, examples and limits.",
  "author": { "name": "777amp" },
  "keywords": ["adhdmaxx", "mini-app", "sdk", "host-api", "expo", "react-native", "ios"]
}`;
  writeFileSync(`${PLUGIN}/.claude-plugin/plugin.json`, `${manifest}\n`);
  const files = pluginFiles();
  writeFileSync(LLMS, llmsFull(files));
  const entries = Object.fromEntries(files.map((p) => [p, strToU8(read(`${PLUGIN}/${p}`))]));
  writeFileSync(ZIP, zipSync(entries, { mtime: new Date(2000, 0, 1) }));
}
