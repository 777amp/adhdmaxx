import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the IPA workflow is manual, unsigned and least-privileged', () => {
  const yml = readFileSync('.github/workflows/build-ios.yml', 'utf8');
  assert.match(yml, /on:\n {2}workflow_dispatch:\npermissions:\n {2}contents: read\n/);
  assert.match(yml, /CODE_SIGNING_ALLOWED=NO/);
  assert.deepEqual([...new Set(yml.match(/secrets\.\w+/g))], ['secrets.BARK_DEVICE_KEY']);
});
test('the share extension is built with extension-only APIs', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync('plugins/withShareExtension.js', 'utf8'), /APPLICATION_EXTENSION_API_ONLY: 'YES'/);
});
