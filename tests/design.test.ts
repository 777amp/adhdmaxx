import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dark, light, syntax } from '../src/theme.ts';

const luminance = (hex: string) => {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
};
const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

test('dark text, accent and syntax colours meet 4.5:1', () => {
  for (const surface of [dark.bg, dark.surface])
    for (const c of [dark.text, dark.secondary, dark.accent, dark.danger, dark.warn, ...Object.values(syntax.dark)]) assert.ok(contrast(c, surface) >= 4.5, `${c} on ${surface}`);
  for (const c of [dark.text, dark.secondary]) assert.ok(contrast(c, dark.elevated) >= 4.5, c);
  assert.ok(contrast(dark.onAccent, dark.accent) >= 4.5);
});

test('light uses system colour names only', () => {
  for (const name of [...Object.values(light), ...Object.values(syntax.light)]) assert.match(name, /^((system|secondary|tertiary)[A-Za-z0-9]+|label|separator|white)$/);
});

test('screens take colours from the theme, not hex literals', () => {
  const files = ['app', 'src'].flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => `${dir}/${f}`),
  );
  assert.ok(files.length > 10);
  for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /['"]#[0-9a-fA-F]{3,8}['"]/, f);
});

test('revoking permissions and removing test apps ask first', () => {
  for (const file of ['app/permissions.tsx', 'app/testing.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /confirmDestructive\(/, file);
    assert.doesNotMatch(source, /onPress=\{\(\) => (take|clean)\(/, file);
  }
});

test('settings rows navigate through Row, keeping every destination', () => {
  const source = readFileSync('app/settings.tsx', 'utf8');
  for (const route of ['/permissions', '/testing', '/reference']) assert.ok(source.includes(`router.push('${route}')`), route);
  for (const label of ['Theme', 'Text size', 'Indent', 'Line numbers', 'Auto indent', 'Version', 'Host API']) assert.ok(source.includes(`label="${label}"`), label);
});

test('mini-app sections stay without separators', () => {
  assert.ok(readFileSync('src/render.tsx', 'utf8').includes('separators={false}'));
});
