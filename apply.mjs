import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const base = '0.41.6';
const next = '0.41.7';
const files = ['package.json', 'package-lock.json', 'app.json'];
const original = files.map((file) => readFileSync(file, 'utf8'));
const [pkg, lock, app] = original.map((value) => JSON.parse(value));
if (pkg.version !== base || lock.version !== base || lock.packages?.['']?.version !== base || app.expo?.version !== base) {
  throw new Error(`Patch requires ${base}; found ${pkg.version}. No version files changed.`);
}
const oldTest = 'node --experimental-strip-types --test tests/core.test.ts';
if (pkg.scripts?.test !== oldTest) throw new Error('Unexpected test script; review before applying.');
// Use the project's installed formatter, without installing or changing dependencies.
execFileSync('node_modules/.bin/biome', ['format', '--write', 'app/index.tsx', 'src/launcher.tsx', 'src/workspace-style.ts', 'src/workspaces.ts', 'src/testing.ts', 'tests/workspace-view.test.ts'], { stdio: 'inherit' });
const version = /("version"\s*:\s*)"0\.41\.6"/g;
let remaining = 2;
const updated = [
  original[0].replace(version, '$1"' + next + '"').replace(oldTest, oldTest + ' tests/workspace-view.test.ts'),
  original[1].replace(version, (match, key) => remaining-- > 0 ? key + '"' + next + '"' : match),
  original[2].replace(version, '$1"' + next + '"'),
];
for (const text of updated) JSON.parse(text);
for (let i = 0; i < files.length; i++) writeFileSync(files[i], updated[i]);
console.log(`ADHDMaxx ${next}: workspace patch applied.`);
