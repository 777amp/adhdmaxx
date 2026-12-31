import { shortcutScripts } from '../src/shortcuts.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byArea, judged, keepTiming, report, toggleMark, watchStall, type Timing } from '../src/report.ts';
import { revoke } from '../src/permissions.ts';
import { CHECKS, type Check, NEWS_RELEASE, RELEASE } from '../src/testing.ts';
import { runHost } from './support/helpers.ts';

test('What’s New is rewritten for every release', () => {
  assert.equal(NEWS_RELEASE, RELEASE, 'update NEWS and NEWS_RELEASE in src/testing.ts');
});

test('the background check installs a finished, Shortcuts-ready script', () => {
  const app = CHECKS.find((c) => c.title === 'Script in background')!.app!;
  assert.deepEqual(shortcutScripts([app]), [{ id: app.id, name: app.name }]);
  assert.match(app.code, /return 'PASS ' \+ host\.run\.input/);
});

test('device checks give the result they promise', async () => {
  for (const { app, expect } of CHECKS) {
    if (!app || expect === undefined) continue;
    // Revoke checks describe the run after revoking.
    const run = revoke(app, ['location', 'clipboard']);
    const last = await runHost(run);
    assert.equal(last.result ?? last.text, expect);
  }
});
test('device results group by area, toggle and export', () => {
  // Fixtures: a release with nothing to test ships no checks.
  const CHECKS: Check[] = ['A', 'B'].map((title) => ({ area: title, title, steps: [], pass: 'p' }));
  assert.deepEqual(
    byArea(CHECKS).flatMap((g) => g.checks.map((c) => c.number)),
    CHECKS.map((_, i) => i + 1),
  );
  const title = CHECKS[0]!.title;
  const marks = toggleMark({}, title, 'fail');
  assert.deepEqual(toggleMark(marks, title, 'fail'), {});
  const text = report('1.0.0', 'ios 26', CHECKS, marks);
  assert.match(text, new RegExp(`1\\. FAIL: ${title}`));
  assert.match(report('1.0.0', 'ios 26', CHECKS, {}), /not run/);
});
test('the report carries the last ten timings', () => {
  let list: Timing[] = [];
  for (let i = 0; i < 12; i++) list = keepTiming(list, { name: 'T', build: i, total: i + 1 });
  assert.deepEqual([list.length, list[0]!.build], [10, 2]);
  assert.match(report('1', 'd', CHECKS, {}, list), /Timings\nT: build 2 ms, total 3 ms/);
  assert.doesNotMatch(report('1', 'd', CHECKS, {}), /^Timings$/m);
});
test('a blocked host shows as a stall, and timings say when the heap is unknown', () => {
  let at = 0;
  const watch = watchStall(50, () => at);
  at = 450;
  assert.equal(watch.worst(), 400);
  watch.stop();
  assert.match(report('1', 'd', CHECKS, {}, [{ name: 'T', build: 1, total: 2, stall: 3, heap: 4_500_000 }]), /longest stall 3 ms, host JS heap 4\.5 MB/);
  assert.match(report('1', 'd', CHECKS, {}, [{ name: 'T', build: 1, total: 2 }]), /heap not reported/);
});
test('recorded runs mark device checks and appear in the report', () => {
  const run = (output: string, session = 'a') => ({ status: 'ok' as const, output, session });
  // Fixtures, not this release's checks, which are replaced every patch.
  const base = { area: 'A', steps: [], pass: 'p' };
  const sql: Check = { ...base, title: 'Twice', judge: (runs) => (runs.length > 1 ? 'pass' : undefined) };
  const restart: Check = { ...base, title: 'Restart', judge: (runs) => (runs.some((r) => r.session !== runs.at(-1)!.session) ? 'pass' : undefined) };
  assert.deepEqual(judged([sql], { [sql.title]: [run('✅')] }), {});
  assert.deepEqual(judged([sql], { [sql.title]: [run('✅'), run('✅')] }), { [sql.title]: 'pass' });
  assert.deepEqual(judged([sql], { [sql.title]: [{ ...run('boom'), status: 'error' }] }), { [sql.title]: 'fail' });
  assert.deepEqual(judged([restart], { [restart.title]: [run('(picked now) ✅'), run('(remembered) ✅', 'b')] }), { [restart.title]: 'pass' });
  assert.match(report('1', 'd', [sql], {}, [], { [sql.title]: [run('a\nb')] }), /run 1 ok: a \| b/);
});
test('a check that ships a test app has a button to open it', () => {
  for (const c of CHECKS) if (c.app) assert.ok(c.open, c.title);
});
test('the report ends with the background lines', () => {
  assert.match(report('1', 'ios', [], {}, [], {}, 'Background: available'), /\n\nBackground: available$/);
});
