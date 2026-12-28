const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const repo = path.dirname(require.resolve('../package.json'));
const legacy =
  '# Issues log\n\n## 2026-12-28, 0.58.0\n| Issue | Cause | Fix | Lesson |\n|---|---|---|---|\n| Example failure | Cause | Proposed fix | Prevent repeat |\n\n## Open risks\n- Native build unverified.\n';
function fixture(t, source) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'adhdmaxx-dx-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'docs'));
  const index = path.join(root, 'docs', 'ISSUES.md');
  if (source !== undefined) fs.writeFileSync(index, source);
  function run(args, input, ok = true) {
    const r = spawnSync(process.execPath, ['--import', 'tsx', 'tools/dx.ts', 'issues', ...args], {
      cwd: repo,
      env: { ...process.env, DX_ROOT: root },
      input: input === undefined ? undefined : JSON.stringify(input),
      encoding: 'utf8',
    });
    assert.equal(r.error, undefined);
    if (!ok) {
      assert.notEqual(r.status, 0, r.stdout);
      return r.stderr;
    }
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  }
  return { root, index, run };
}
test('migrate dry-run, preserve original, generate records and index, idempotence', (t) => {
  const { root, index, run } = fixture(t, legacy);
  assert.equal(run(['migrate', '--dry-run']).records.length, 2);
  assert.equal(fs.readFileSync(index, 'utf8'), legacy);
  assert.equal(fs.existsSync(path.join(root, 'docs', 'issues')), false);
  assert.match(run(['index'], undefined, false), /migrate/);
  assert.equal(run(['migrate']).migrated, 2);
  assert.equal(fs.readFileSync(path.join(root, 'docs', 'archive', 'ISSUES-legacy.md'), 'utf8'), legacy);
  assert.equal(run(['show', 'ISSUE-0001']).meta.status, 'fix-proposed');
  assert.equal(run(['show', 'ISSUE-0002']).meta.status, 'open');
  assert.match(fs.readFileSync(index, 'utf8'), /issues\/ISSUE-0002.md/);
  assert.equal(run(['migrate']).already_migrated, true);
  assert.equal(run(['validate']).count, 2);
});
test('CRUD, search, resolution, recurrence, stale index and validation', (t) => {
  const { root, index, run } = fixture(t);
  const data = { title: 'Test issue', body: '# Problem\n\nExample\n\n## Prevention\n\nFirst line\nSecond line\n\n## History\n' };
  assert.equal(run(['new', '--stdin'], data).meta.id, 'ISSUE-0001');
  assert.equal(run(['search', 'second line']).length, 1);
  assert.equal(run(['open']).length, 1);
  run(['update', 'ISSUE-0001', '--stdin'], { status: 'investigating' });
  assert.match(run(['resolve', 'ISSUE-0001', '--evidence'], undefined, false), /evidence/);
  assert.match(run(['update', 'ISSUE-0001', '--stdin'], { status: 'resolved' }, false), /evidence/);
  assert.equal(run(['resolve', 'ISSUE-0001', '--evidence', 'Fixture verification']).meta.status, 'resolved');
  assert.equal(run(['lessons'])[0].prevention, 'First line\nSecond line');
  assert.equal(run(['open']).length, 0);
  assert.equal(run(['reopen', 'ISSUE-0001']).meta.occurrences, 2);
  assert.match(run(['show', 'ISSUE-0001']).body, /Fixture verification/);
  assert.equal(run(['stats']).outstanding, 1);
  assert.equal(run(['new', '--stdin'], { title: 'Next issue' }).meta.id, 'ISSUE-0002');
  fs.appendFileSync(index, '\nstale');
  assert.match(run(['validate'], undefined, false), /stale/);
  run(['index']);
  assert.equal(run(['validate']).count, 2);
  fs.mkdirSync(path.join(root, 'docs', 'issues', '.dx-lock'));
  assert.match(run(['new', '--stdin'], { title: 'Locked' }, false), /locked/);
});
test('unexpected legacy content is rejected without data loss', (t) => {
  const source = `${legacy}\nUnknown line\n`;
  const { root, index, run } = fixture(t, source);
  assert.match(run(['migrate'], undefined, false), /Unrecognized legacy line/);
  assert.equal(fs.readFileSync(index, 'utf8'), source);
  assert.equal(fs.existsSync(path.join(root, 'docs', 'archive', 'ISSUES-legacy.md')), false);
});
