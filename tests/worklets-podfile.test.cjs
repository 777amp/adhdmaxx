const assert = require('node:assert/strict');
const { test } = require('node:test');
const { patchPodfile } = require('../plugins/withWorkletsApiTarget');
const podfile = "target 'ADHDMaxx' do\n  post_install do |installer|\n    react_native_post_install(\n      installer,\n      config[:reactNativePath],\n    )\n  end\nend\n";
test('adds API definition only to adapter after React Native post-install', () => {
  const result = patchPodfile(podfile);
  assert.match(result, /react_native_post_install\([\s\S]*?\n {4}\)\n {4}# adhdmaxx-worklets-api-target begin/);
  assert.match(result, /next unless target\.name == 'ExpoModulesWorkletsAdapter'/);
  assert.ok(result.includes('WORKLETS_STABLE_API_TARGET=\\"0.14.0\\"'));
  assert.match(result, /target\.build_configurations\.each/);
  assert.equal(result.match(/post_install do/g).length, 1);
  assert.equal(patchPodfile(result), result);
});
test('rejects changed or partially patched Podfiles', () => {
  assert.throws(() => patchPodfile('target "app" do\nend\n'), /post_install changed/);
  assert.throws(() => patchPodfile('# adhdmaxx-worklets-api-target begin\n'), /Incomplete/);
});
test('preserves CRLF and rejects duplicate anchors', () => {
  const result = patchPodfile(podfile.replace(/\n/g, '\r\n'));
  assert.equal(result.replace(/\r\n/g, '').includes('\n'), false);
  assert.equal(patchPodfile(result), result);
  assert.throws(() => patchPodfile(podfile + podfile), /post_install changed/);
});
