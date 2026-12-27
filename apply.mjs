import { readFileSync, writeFileSync } from 'node:fs';
const [from, to] = ['0.48.0', '0.49.0'];
const edits = [
  ['package.json', (j) => [j]],
  ['package-lock.json', (j) => [j, j.packages['']]],
  ['app.json', (j) => [j.expo]],
];
const out = edits.map(([file, targets]) => {
  const json = JSON.parse(readFileSync(file, 'utf8'));
  for (const t of targets(json)) {
    if (t.version !== from && t.version !== to) throw new Error(`${file}: expected ${from}, found ${t.version}`);
    t.version = to;
  }
  return [file, `${JSON.stringify(json, null, 2)}\n`];
});
for (const [file, text] of out) writeFileSync(file, text);
console.log(`Now ${to}`);
