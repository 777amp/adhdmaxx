import { compile } from '../src/compile.ts';
import { copyFile, copyFolder, fileTree, renameFile, parseZip, readAsset, zipApp } from '../src/pack.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compilePlace, filterLogs } from '../src/logs.ts';
import { autoIndent, editorPrefs, findAll, lineRange, newHistory, place, record, redo, replaceRanges, shift, undo, widest } from '../src/editor.ts';
import { mark, highlight, HIGHLIGHT_MAX } from '../src/highlight.ts';

import { runGuest, fixture } from './support/helpers.ts';

test('regression: editor import reads a ZIP as binary and restores the TS project', async () => {
  for (const name of ['project-stored.zip', 'project-deflated.zip']) {
    const asset = readAsset(name, fixture(name));
    assert.ok(asset.kind === 'app');
    const { code, files, ts } = asset.pack;
    assert.equal(ts, true);
    assert.deepEqual(Object.keys(files!).sort(), ['bin/add.wasm', 'data/config.json', 'lib/math.ts', 'style.css']);
    const built = compile(code, files, ts);
    // The guest has no DOM here, so the stylesheet is left out of the run.
    const { 'style.css': _, ...run } = built.files;
    assert.deepEqual(await runGuest(built.code, run), { method: 'done', result: '15' });
    assert.deepEqual(parseZip(zipApp(asset.pack)).files, files);
  }
});
test('highlighting keeps every character and colors by language', () => {
  // biome-ignore lint/suspicious/noTemplateCurlyInString: the highlighted source contains a template placeholder on purpose
  const code = 'const a: number = `x${1 + 2}y`; // note\n';
  const spans = highlight(code, 'main.ts');
  assert.equal(spans.map((s) => s.text).join(''), code);
  for (const kind of ['keyword', 'string', 'number', 'comment'])
    assert.ok(
      spans.some((s) => s.kind === kind),
      kind,
    );
  for (const path of ['a.js', 'a.json', 'a.html', 'a.css']) {
    const text = '<p class="a">{"b": 1} /* c */</p>';
    assert.equal(
      highlight(text, path)
        .map((s) => s.text)
        .join(''),
      text,
    );
  }
  assert.deepEqual(highlight('const', 'a.txt'), [{ text: 'const' }]);
  assert.equal(highlight(' '.repeat(HIGHLIGHT_MAX + 1), 'a.js').length, 1);
});
test('Return keeps and adds indent, buttons shift lines', () => {
  assert.equal(autoIndent('if (a) {', 'if (a) {\n', 8)!.text, 'if (a) {\n  ');
  assert.equal(autoIndent('  x\n\ny', '  x\n\n\ny', 3)!.text, '  x\n  \n\ny');
  assert.equal(autoIndent('  x', '  x\n', 4)!.sel.start, 6); // cursor already reported as moved
  assert.equal(autoIndent('a', 'ab', 1), null);
  assert.deepEqual(shift('a\nb', { start: 0, end: 3 }, 1), { text: '  a\n  b', sel: { start: 2, end: 7 } });
  assert.equal(shift('  a\n  b', { start: 0, end: 4 }, -1).text, 'a\n  b');
  assert.deepEqual(shift('a', { start: 0, end: 0 }, -1), { text: 'a', sel: { start: 0, end: 0 } });
});
test('undo groups quick typing and redo restores', () => {
  let h = newHistory();
  h = record(h, '', 'a', 1000);
  h = record(h, 'a', 'ab', 1100);
  h = record(h, 'ab', 'ab ', 1200);
  h = record(h, 'ab ', 'ab c', 5000);
  let text = 'ab c';
  [h, text] = undo(h, text);
  assert.equal(text, 'ab ');
  [h, text] = undo(h, text);
  assert.equal(text, 'ab');
  [h, text] = undo(h, text);
  assert.equal(text, '');
  [h, text] = undo(h, text);
  assert.equal(text, '');
  [h, text] = redo(h, text);
  assert.equal(text, 'ab');
  assert.equal(record(h, text, 'z', 9000).future.length, 0);
});
test('undo keeps typing apart from a deletion, paste or move just before it', () => {
  // Delete, then type at once: one undo removes only the typing.
  let h = record(newHistory(), 'ab;', 'ab', 1000);
  h = record(h, 'ab', 'abx', 1100);
  h = record(h, 'abx', 'abxy', 1200);
  assert.equal(undo(h, 'abxy')[1], 'ab');
  h = record(newHistory(), '', 'pasted', 1000);
  h = record(h, 'pasted', 'pasted!', 1100);
  assert.equal(undo(h, 'pasted!')[1], 'pasted');
  h = record(newHistory(), 'one two', 'onex two', 1000);
  h = record(h, 'onex two', 'onex twoy', 1100);
  assert.equal(undo(h, 'onex twoy')[1], 'onex two');
});
test('outdent moves a selection end only by what was removed before it', () => {
  assert.deepEqual(shift('  abc\n  x', { start: 0, end: 7 }, -1), { text: 'abc\nx', sel: { start: 0, end: 4 } });
  assert.deepEqual(shift('  abc\n  x', { start: 0, end: 9 }, -1), { text: 'abc\nx', sel: { start: 0, end: 5 } });
});
test('search is literal, replace keeps the rest, marks keep the text', () => {
  const code = 'A.a a*a a.A';
  assert.equal(findAll(code, 'a.a').length, 2);
  assert.equal(findAll(code, '').length, 0);
  assert.equal(replaceRanges(code, findAll(code, 'a.a'), '$&'), '$& a*a $&');
  const marked = mark(highlight('const cat = 1;', 'a.js'), findAll('const cat = 1;', 'st ca'), 0);
  assert.equal(marked.map((s) => s.text).join(''), 'const cat = 1;');
  assert.equal(
    marked
      .filter((s) => s.mark === 'current')
      .map((s) => s.text)
      .join(''),
    'st ca',
  );
  assert.deepEqual(place('ab\ncd', 4), { line: 1, column: 1 });
  assert.equal(widest('a\n\tb'), 5);
});
test('the file tree nests folders, rename and copy stay inside the rules', () => {
  assert.deepEqual(
    fileTree(['b.js', 'a/c/d.js', 'a/e.js']).map((e) => `${e.depth}:${e.path}`),
    ['0:a/', '1:a/c/', '2:a/c/d.js', '1:a/e.js', '0:b.js'],
  );
  const files = { 'a.js': '1', 'b.js': '2' };
  assert.deepEqual(Object.keys(renameFile(files, 'a.js', 'lib/a.js')), ['lib/a.js', 'b.js']);
  assert.throws(() => renameFile(files, 'a.js', 'b.js'), /exists/);
  assert.throws(() => renameFile(files, 'a.js', '../a.js'), /not allowed/);
  assert.throws(() => renameFile(files, 'a.js', 'main.js'), /reserved/);
  assert.throws(() => renameFile(files, 'a.js', 'a.wasm'), /wasm/);
  const once = copyFile(files, 'a.js');
  assert.equal(once.path, 'a copy.js');
  assert.equal(copyFile(once.files, 'a.js').path, 'a copy 2.js');
});
test('console filters, error places and line ranges', () => {
  const logs = [
    { level: 'log', text: 'Hi' },
    { level: 'warn', text: 'slow' },
    { level: 'error', text: 'Boom hi' },
  ] as const;
  assert.equal(filterLogs([...logs], 'warn', '').length, 2);
  assert.equal(filterLogs([...logs], 'error', '').length, 1);
  assert.equal(filterLogs([...logs], 'all', 'HI').length, 2);
  assert.deepEqual(compilePlace('lib/a.ts: Unexpected token (3:5)'), { file: 'lib/a.ts', line: 3 });
  assert.deepEqual(compilePlace('main.ts: bad (1:1)'), { file: undefined, line: 1 });
  assert.equal(compilePlace('nothing'), undefined);
  assert.deepEqual(lineRange('ab\ncde\n', 2), { start: 3, end: 6 });
  assert.deepEqual(lineRange('ab', 99), { start: 0, end: 2 });
});
test('folders copy whole, and editor preferences fall back safely', () => {
  const files = { 'a/x.js': '1', 'a/b/y.js': '2', 'ab.js': '3' };
  const once = copyFolder(files, 'a/');
  assert.deepEqual(
    Object.keys(once).filter((p) => p.startsWith('a copy/')),
    ['a copy/x.js', 'a copy/b/y.js'],
  );
  assert.ok(Object.hasOwn(copyFolder(once, 'a/'), 'a copy 2/x.js'));
  assert.equal(Object.keys(once).length, 5);
  assert.deepEqual(editorPrefs({ size: 'huge' as never, lineNumbers: false }), { size: 'medium', indent: '  ', lineNumbers: false, autoIndent: true });
  assert.equal(shift('a', { start: 0, end: 0 }, 1, '\t').text, '\ta');
  assert.equal(shift('      a', { start: 0, end: 0 }, -1, '    ').text, '  a');
  assert.equal(autoIndent('{', '{\n', 1, '    ')!.text, '{\n    ');
});
test('undo history is bounded by size and keeps the newest step', () => {
  let h = newHistory();
  const big = 'x'.repeat(900_000);
  for (let i = 0; i < 5; i++) h = record(h, `${big}${i}`, `${big}${i + 1}`, i * 1000);
  assert.equal(h.past.length, 2);
  assert.equal(h.past.at(-1), `${big}4`);
});
