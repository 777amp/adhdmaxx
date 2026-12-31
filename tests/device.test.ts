import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearNotifications, notifyCall } from '../src/notify.ts';
import { deviceCall, type Native } from '../src/device.ts';
import { notifierOf } from './support/helpers.ts';

test('device calls validate input', async () => {
  const native = { haptic: async () => {} } as unknown as Native;
  await assert.rejects(deviceCall(native, 'haptics.play', 'boom'), /Haptic types/);
  await assert.rejects(deviceCall(native, 'clipboard.write', '', 1), /text/);
  await assert.rejects(deviceCall(native, 'share.text', '', ''), /text/);
});
test('notifications are scoped, validated and capped per app', async () => {
  const ids = new Set(['b:x']);
  const n = notifierOf(ids);
  const ok = { title: 't', seconds: 5 };
  for (let i = 0; i < 20; i++) await notifyCall(n, 'a', 'notify.schedule', `n${i}`, ok);
  await assert.rejects(notifyCall(n, 'a', 'notify.schedule', 'more', ok), /Too many/);
  await notifyCall(n, 'a', 'notify.schedule', 'n0', ok);
  assert.deepEqual(await notifyCall(n, 'b', 'notify.list', ''), ['x']);
  await assert.rejects(notifyCall(n, 'a', 'notify.cancel', 'b:x'), /names/);
  await assert.rejects(notifyCall(n, 'a', 'notify.schedule', 'z', { title: 't', seconds: NaN }), /Seconds/);
  await assert.rejects(notifyCall(notifierOf(new Set(), false), 'a', 'notify.schedule', 'z', ok), /off/);
  await clearNotifications(n, 'a');
  assert.deepEqual([...ids], ['b:x']);
});
