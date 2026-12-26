import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guestHtml, limiter, parseEvent } from '../src/core.ts';

test('bridge drops off-contract messages', () => {
  for (const bad of ['x', 'null', '{"method":"eval"}', '{"method":"storage.get","id":"1;alert()","key":"a"}', 'a'.repeat(100_001)])
    assert.equal(parseEvent(bad), null);
  assert.equal(parseEvent('{"method":"storage.get","id":1,"key":"a"}')?.method, 'storage.get');
});

test('guest code cannot break out and the script parses', () => {
  const html = guestHtml('</script><b>');
  assert.equal(html.split('</script>').length, 2);
  new Function(html.split('<script>')[1]!.split('</script>')[0]!);
});

test('limiter caps a burst and resets', () => {
  const allow = limiter(2);
  assert.deepEqual([1000, 1001, 1002, 2000].map(allow), [true, true, false, true]);
});
