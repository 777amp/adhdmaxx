/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { parse, stringify } from 'yaml';

type Meta = {
  id: string;
  title: string;
  status: string;
  category: string;
  severity: string;
  created: string;
  updated: string;
  verification: string;
  occurrences: number;
  [key: string]: unknown;
};
type Issue = { meta: Meta; body: string };
type Input = Record<string, unknown>;

const root = path.resolve(process.env.DX_ROOT || execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim());
const dir = path.join(root, 'docs', 'issues');
const index = path.join(root, 'docs', 'ISSUES.md');
const archive = path.join(root, 'docs', 'archive', 'ISSUES-legacy.md');
const marker = '<!-- dx-generated -->';
const statuses = ['open', 'investigating', 'fix-proposed', 'resolved', 'blocked'];
const idPattern = /^ISSUE-\d{4,}$/;
const today = () => new Date().toISOString().slice(0, 10);
const output = (value: unknown) => console.log(JSON.stringify(value, null, 2));
const fail = (message: string): never => {
  throw new Error(message);
};
const nonempty = (v: unknown): v is string => typeof v === 'string' && Boolean(v.trim());
function record(value: unknown): Input {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail('Expected a JSON object');
  return value as Input;
}
function filename(id: string) {
  if (!idPattern.test(id)) return fail(`Invalid issue ID: ${id}`);
  return path.join(dir, `${id}.md`);
}
function validate(i: Issue) {
  const m = i.meta;
  filename(m.id);
  for (const key of ['title', 'category', 'severity', 'created', 'updated', 'verification']) {
    if (!nonempty(m[key])) fail(`Missing or invalid ${key}: ${m.id}`);
  }
  if (!statuses.includes(m.status) || !Number.isSafeInteger(m.occurrences) || m.occurrences < 1) fail(`Invalid status or occurrences: ${m.id}`);
  if (!['pending', 'verified'].includes(m.verification)) fail(`Invalid verification: ${m.id}`);
  if (m.status === 'resolved' && (m.verification !== 'verified' || !nonempty(m.evidence))) fail(`Resolved issues require verified evidence: ${m.id}`);
  if (m.status !== 'resolved' && m.verification === 'verified') fail(`Verified status requires resolution: ${m.id}`);
  if (typeof i.body !== 'string') fail(`Invalid body: ${m.id}`);
}
function decode(source: string): Issue {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return fail('Missing YAML frontmatter');
  const meta = record(parse(match[1])) as Meta;
  const i = { meta, body: match[2] };
  validate(i);
  return i;
}
function all(): Issue[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((n) => /^ISSUE-\d{4,}\.md$/.test(n))
    .sort()
    .map((n) => {
      const i = decode(fs.readFileSync(path.join(dir, n), 'utf8'));
      if (n !== `${i.meta.id}.md`) fail(`Filename and ID differ: ${n}`);
      return i;
    });
}
function get(id: string, rows = all()) {
  filename(id);
  return rows.find((i) => i.meta.id === id) ?? fail(`Issue not found: ${id}`);
}
function atomic(p: string, content: string) {
  const temp = `${p}.tmp-${randomUUID()}`;
  try {
    fs.writeFileSync(temp, content, { flag: 'wx' });
    fs.renameSync(temp, p);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}
function save(i: Issue) {
  validate(i);
  atomic(filename(i.meta.id), `---\n${stringify(i.meta)}---\n${i.body}`);
}
function locked<T>(fn: () => T): T {
  fs.mkdirSync(dir, { recursive: true });
  const lock = path.join(dir, '.dx-lock');
  try {
    fs.mkdirSync(lock);
  } catch {
    return fail('Issue store locked; check for active writer before removing a stale lock');
  }
  try {
    return fn();
  } finally {
    fs.rmdirSync(lock);
  }
}
function indexAllowed() {
  if (fs.existsSync(index) && !fs.readFileSync(index, 'utf8').startsWith(marker)) fail('Legacy ISSUES.md exists; run issues migrate first');
}
function renderIndex(rows: Issue[]) {
  const cell = (s: string) =>
    s
      .replace(/\\/g, '\\\\')
      .replace(/\|/g, '\\|')
      .replace(/[\r\n]/g, ' ');
  const open = rows.filter((i) => i.meta.status !== 'resolved').length;
  return (
    marker +
    '\n# Issue tracker\n\nCLI: see [DX guide](tools/DX.md). Edit individual records, not this generated index.\n\n' +
    'Total: ' +
    rows.length +
    ' | Outstanding: ' +
    open +
    ' | Resolved: ' +
    (rows.length - open) +
    '\n\n' +
    '| ID | Title | Status | Category | Severity |\n|---|---|---|---|---|\n' +
    rows.map(({ meta: m }) => `| [${m.id}](issues/${m.id}.md) | ${cell(m.title)} | ${m.status} | ${cell(m.category)} | ${cell(m.severity)} |`).join('\n') +
    '\n'
  );
}
function regenerate() {
  indexAllowed();
  atomic(index, renderIndex(all()));
}
function nextId(rows: Issue[]) {
  return `ISSUE-${String(rows.reduce((max, i) => Math.max(max, Number(i.meta.id.slice(6))), 0) + 1).padStart(4, '0')}`;
}
const template = '# Problem\n\n## Root cause\n\n## Reproduction\n\n## Solution\n\n## Prevention\n\n## Verification\n\n## History\n';
function create(data: Input, rows: Issue[]) {
  if (!nonempty(data.title)) return fail('title is required');
  if (data.body !== undefined && typeof data.body !== 'string') fail('body must be Markdown text');
  const { body, ...rest } = data;
  const i: Issue = {
    meta: { category: 'dx', severity: 'medium', status: 'open', verification: 'pending', occurrences: 1, ...rest, id: nextId(rows), title: data.title, created: today(), updated: today() },
    body: typeof body === 'string' ? body : template,
  };
  validate(i);
  return i;
}
function update(i: Issue, data: Input) {
  const { body, ...rest } = data;
  if (body !== undefined && typeof body !== 'string') fail('body must be Markdown text');
  const updated: Issue = { meta: { ...i.meta, ...rest, id: i.meta.id, created: i.meta.created, updated: today() }, body: typeof body === 'string' ? body : i.body };
  validate(updated);
  return updated;
}
function mutate(fn: (rows: Issue[]) => Issue) {
  return locked(() => {
    indexAllowed();
    const rows = all();
    const i = fn(rows);
    save(i);
    regenerate();
    return i;
  });
}
function history(i: Issue, event: string) {
  const line = `- ${today()}: ${event.replace(/[\r\n]+/g, ' ')}\n`;
  const body = i.body.trimEnd();
  return body + (/(^|\n)## History\s*(\n|$)/.test(body) ? '\n' : '\n\n## History\n\n') + line;
}
function legacyRecords(source: string) {
  const rows: Issue[] = [];
  let context = '';
  let risk = false;
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^# Issues log$/i.test(line)) continue;
    if (line.startsWith('## ')) {
      context = line.slice(3);
      risk = /^Open risks$/i.test(context);
      continue;
    }
    if (/^\|\s*Issue\s*\|\s*Cause\s*\|\s*Fix\s*\|\s*Lesson\s*\|$/i.test(line) || /^\|[-: |]+\|$/.test(line)) continue;
    const cells = line.startsWith('|')
      ? line
          .slice(1, -1)
          .split(/(?<!\\)\|/)
          .map((s) => s.trim())
      : [];
    let title: string, body: string, status: string;
    if (cells.length === 4 && cells.every(Boolean)) {
      const [problem, cause, fix, lesson] = cells;
      title = problem;
      status = /left as is|out of scope/i.test(fix) ? 'open' : 'fix-proposed';
      body =
        '# Problem\n\n' +
        problem +
        '\n\n## Root cause\n\n' +
        cause +
        '\n\n## Solution\n\n' +
        fix +
        '\n\n## Prevention\n\n' +
        lesson +
        '\n\n## Verification\n\nImported historical report; independent verification pending.\n';
    } else if (risk && /^- /.test(line)) {
      title = line.slice(2);
      status = 'open';
      body = `# Problem\n\n${title}\n\n## Verification\n\nUnresolved risk from the legacy log.\n`;
    } else {
      return fail(`Unrecognized legacy line; migration aborted: ${line}`);
    }
    const i = create(
      { title, status, category: risk ? 'risk' : 'dx', severity: 'untriaged', legacy_context: context, body: `${body}\n## History\n\n- Imported from docs/ISSUES.md: ${context}\n` },
      rows,
    );
    const date = context.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    if (date) i.meta.created = date;
    rows.push(i);
  }
  if (!rows.length) fail('No legacy records found');
  return rows;
}
function migrate(dryRun: boolean) {
  if (!fs.existsSync(index)) fail('No docs/ISSUES.md to migrate');
  if (fs.readFileSync(index, 'utf8').startsWith(marker)) return { migrated: 0, already_migrated: true };
  const run = () => {
    const source = fs.readFileSync(index, 'utf8');
    if (source.startsWith(marker)) return { migrated: 0, already_migrated: true };
    if (all().length) fail('Existing issue records found; refusing to merge legacy log automatically');
    const rows = legacyRecords(source);
    if (dryRun) return { dry_run: true, records: rows.map((i) => i.meta) };
    if (fs.existsSync(archive)) fail('Legacy archive already exists; refusing to overwrite');
    fs.mkdirSync(path.dirname(archive), { recursive: true });
    fs.writeFileSync(archive, source, { flag: 'wx' });
    const written: string[] = [];
    try {
      for (const i of rows) {
        save(i);
        written.push(filename(i.meta.id));
      }
      const checked = all();
      if (checked.length !== rows.length) fail('Migration verification count mismatch');
      atomic(index, renderIndex(checked));
    } catch (e) {
      for (const p of written) fs.unlinkSync(p);
      throw e; // Keep the original log and archive for recovery.
    }
    return { migrated: rows.length, archive: path.relative(root, archive) };
  };
  return dryRun ? run() : locked(run);
}
const help = {
  usage: 'npx --no-install tsx tools/dx.ts issues <command>',
  commands: [
    'list [--json]',
    'open',
    'show ID',
    'search QUERY',
    'new --stdin',
    'update ID --stdin',
    'resolve ID --evidence TEXT',
    'reopen ID',
    'validate',
    'index',
    'stats',
    'lessons',
    'migrate [--dry-run]',
  ],
  guide: 'docs/tools/DX.md',
};
function main() {
  const a = process.argv.slice(2).filter((x) => x !== '--json');
  if (a[0] === 'issues') a.shift();
  const [cmd, id, ...rest] = a;
  const stdin = () => record(JSON.parse(fs.readFileSync(0, 'utf8')));
  const exact = (n: number) => {
    if (a.length !== n) fail('Invalid arguments; see help');
  };
  switch (cmd) {
    case undefined:
    case 'help':
    case '--help':
      output(help);
      break;
    case 'list':
      exact(1);
      output(all().map((i) => i.meta));
      break;
    case 'open':
      exact(1);
      output(
        all()
          .filter((i) => i.meta.status !== 'resolved')
          .map((i) => i.meta),
      );
      break;
    case 'show':
      exact(2);
      output(get(id));
      break;
    case 'search': {
      const q = [id, ...rest].join(' ').trim().toLowerCase();
      if (!q) fail('Search query required');
      output(
        all()
          .filter((i) => JSON.stringify(i).toLowerCase().includes(q))
          .map((i) => i.meta),
      );
      break;
    }
    case 'new':
      exact(2);
      if (id !== '--stdin') fail('Use new --stdin');
      output(mutate((rows) => create(stdin(), rows)));
      break;
    case 'update':
      exact(3);
      if (rest[0] !== '--stdin') fail('Use update ID --stdin');
      output(mutate((rows) => update(get(id, rows), stdin())));
      break;
    case 'resolve': {
      const evidence = rest.slice(1).join(' ').trim();
      if (rest[0] !== '--evidence' || !evidence) fail('Use resolve ID --evidence TEXT');
      output(
        mutate((rows) => {
          const i = get(id, rows);
          return update(i, { status: 'resolved', verification: 'verified', evidence, body: history(i, `Resolved: ${evidence}`) });
        }),
      );
      break;
    }
    case 'reopen':
      exact(2);
      output(
        mutate((rows) => {
          const i = get(id, rows);
          if (i.meta.status !== 'resolved') fail('Only resolved issues can be reopened');
          return update(i, {
            status: 'open',
            verification: 'pending',
            evidence: null,
            occurrences: i.meta.occurrences + 1,
            body: history(i, `Reopened; previous verification: ${String(i.meta.evidence)}`),
          });
        }),
      );
      break;
    case 'validate': {
      exact(1);
      const rows = all();
      indexAllowed();
      if (fs.existsSync(index) && fs.readFileSync(index, 'utf8') !== renderIndex(rows)) fail('Issue index is stale; run issues index');
      if (rows.length && !fs.existsSync(index)) fail('Issue index is missing; run issues index');
      output({ valid: true, count: rows.length });
      break;
    }
    case 'index':
      exact(1);
      locked(regenerate);
      output({ ok: true });
      break;
    case 'stats': {
      exact(1);
      const rows = all();
      const counts = Object.fromEntries(statuses.map((s) => [s, rows.filter((i) => i.meta.status === s).length]));
      output({ total: rows.length, outstanding: rows.filter((i) => i.meta.status !== 'resolved').length, counts });
      break;
    }
    case 'lessons':
      exact(1);
      output(
        all()
          .filter((i) => i.meta.status === 'resolved')
          .map((i) => ({ id: i.meta.id, title: i.meta.title, prevention: i.body.match(/^## Prevention[ \t]*\r?\n([\s\S]*?)(?=^#{1,2} |(?![\s\S]))/m)?.[1]?.trim() || '' }))
          .filter((i) => i.prevention),
      );
      break;
    case 'migrate':
      if (a.length > 2 || (id && id !== '--dry-run')) fail('Use migrate [--dry-run]');
      output(migrate(id === '--dry-run'));
      break;
    default:
      fail(`Unknown command: ${cmd}; see help`);
  }
}
try {
  main();
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}
