import { parseOpened, incoming, LINK_INPUT_MAX, linkTarget, parseLink, parseShare, runLink } from '../src/links.ts';
import { copyApp, denied } from '../src/core.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { granted, requestable, revoke } from '../src/permissions.ts';
import { shortcutScripts } from '../src/shortcuts.ts';
import { redirectSystemPath } from '../app/+native-intent.ts';

test('a copy gets a new id and no storage permission', () => {
  const [, copy] = copyApp([{ id: 'a', name: 'A', code: '1', storage: true }], 'a', 'b');
  assert.deepEqual(copy, {
    id: 'b',
    name: 'A copy',
    code: '1',
    storage: false,
    secrets: false,
    hosts: [],
    clipboard: false,
    photos: false,
    notify: false,
    folders: false,
    bluetooth: false,
    lan: false,
    location: false,
    launcher: false,
    scripts: false,
    shortcuts: false,
    links: false,
  });
});
test('revoking removes only what was asked and keeps the app', () => {
  const app = { id: 'a', name: 'A', code: '1', storage: true, location: true, hosts: ['a.com'] };
  assert.deepEqual(
    granted(app).map((p) => p.key),
    ['storage', 'location', 'hosts'],
  );
  const less = revoke(app, ['hosts', 'location']);
  assert.deepEqual([less.storage, less.id, less.code], [true, 'a', '1']);
  assert.equal(denied(less, 'location.get'), 'Location permission not granted');
  assert.equal(denied(less, 'net.fetch'), null);
  assert.deepEqual(
    granted(
      revoke(
        app,
        granted(app).map((p) => p.key),
      ),
    ),
    [],
  );
});
test('Shortcuts sees only enabled scripts, and a copy starts without access', () => {
  const app = (id: string, patch: object) => ({ id, name: id, code: '', storage: false, ...patch });
  const apps = [app('on', { kind: 'script', shortcuts: true }), app('off', { kind: 'script' }), app('page', { shortcuts: true }), app('gone', { kind: 'script', shortcuts: true, disabled: true })];
  assert.deepEqual(shortcutScripts(apps), [{ id: 'on', name: 'on' }]);
  assert.equal(copyApp(apps, 'on', 'next').at(-1)!.shortcuts, false);
});
test('permission requests respect the manifest', () => {
  requestable({}, 'clipboard');
  requestable({ needs: ['net:a.com'] }, 'net:a.com');
  assert.throws(() => requestable({}, 'camera'), { code: 'invalid' });
  assert.throws(() => requestable({ needs: ['storage'] }, 'secrets'), { code: 'permission' });
});
test('only an exact run link is accepted', () => {
  assert.deepEqual(parseLink(runLink('abc-1')), { id: 'abc-1', input: null });
  assert.deepEqual(parseLink('adhdmaxx://run/abc?input=a%20b%26c'), { id: 'abc', input: 'a b&c' });
  for (const bad of [
    'adhdmaxx://permissions',
    'adhdmaxx://edit/abc',
    'adhdmaxx://run/abc?shortcut=1',
    'adhdmaxx://run/abc?input=1&check=x',
    'adhdmaxx://run/abc#x',
    'adhdmaxx://run/a/b',
    'adhdmaxx://run/abc?input=%E0%A4%A',
    `adhdmaxx://run/abc?input=${'a'.repeat(LINK_INPUT_MAX + 1)}`,
    'https://run/abc',
    'exp://10.0.0.1:8081/--/run/abc',
    null,
  ])
    assert.equal(parseLink(bad), null, String(bad));
});
test('a link runs only an app with Allow links on, and a copy starts without it', () => {
  const app = (id: string, patch: object) => ({ id, name: id, code: '', storage: false, ...patch });
  const apps = [app('on', { links: true }), app('off', {}), app('gone', { links: true, disabled: true })];
  assert.equal(linkTarget(apps, 'on')?.id, 'on');
  assert.equal(linkTarget(apps, 'off'), undefined);
  assert.equal(linkTarget(apps, 'gone'), undefined);
  assert.equal(copyApp(apps, 'on', 'next').at(-1)!.links, false);
});
test('outside URLs never navigate by path; a valid link is set aside once', () => {
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://permissions', initial: true }), '/');
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://edit/abc', initial: false }), null);
  assert.equal(incoming.take(), null);
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://run/abc?input=hi', initial: false }), null);
  assert.deepEqual(incoming.take(), { id: 'abc', input: 'hi' });
  assert.equal(incoming.take(), null);
});
test('shared text is accepted from the share URL only, and set aside once', () => {
  assert.equal(parseShare('adhdmaxx://share?text=a%20b%26c%23+d'), 'a b&c#+d');
  for (const bad of [
    'adhdmaxx://share',
    'adhdmaxx://share?text=',
    'adhdmaxx://share?text=a&x=1',
    'adhdmaxx://share?text=%E0%A4%A',
    `adhdmaxx://share?text=${'a'.repeat(LINK_INPUT_MAX + 1)}`,
    'https://share?text=a',
    null,
  ])
    assert.equal(parseShare(bad), null, String(bad));
  assert.equal(redirectSystemPath({ path: 'adhdmaxx://share?text=hi', initial: false }), null);
  assert.deepEqual(incoming.take(), { shared: 'hi' });
});
test('only files iOS put in the Inbox are opened', () => {
  assert.ok(parseOpened('file:///var/x/Documents/Inbox/a%20b.txt'));
  for (const bad of ['file:///var/x/Documents/a.txt', 'file:///var/x/Documents/Inbox/../a', 'file:///var/x/Documents/Inbox/%2e%2e', 'https://a.com/Documents/Inbox/a'])
    assert.equal(parseOpened(bad), null, bad);
});
test('the share extension sends a file’s text, not its path', () => {
  const swift = readFileSync('plugins/share/ShareViewController.swift', 'utf8');
  assert.ok(swift.indexOf('file.isFileURL') < swift.indexOf('(value as? URL)?.absoluteString'));
  assert.match(swift, /String\(contentsOf: file, encoding: \.utf8\)/);
});
