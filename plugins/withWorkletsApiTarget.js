// Worklets API target workaround; remove when adapter podspec defines it.
const { withPodfile } = require('expo/config-plugins');
const begin = '# adhdmaxx-worklets-api-target begin';
const end = '# adhdmaxx-worklets-api-target end';
const block = String.raw`    ${begin}
    installer.pods_project.targets.each do |target|
      next unless target.name == 'ExpoModulesWorkletsAdapter'
      target.build_configurations.each do |build_config|
        settings = build_config.build_settings
        key = 'GCC_PREPROCESSOR_DEFINITIONS'
        definition = 'WORKLETS_STABLE_API_TARGET=\"0.14.0\"'
        existing = settings.fetch(key, '$(inherited)')
        next if Array(existing).any? { |value| value.include?('WORKLETS_STABLE_API_TARGET=') }
        settings[key] = existing.is_a?(Array) ? existing + [definition] : "#{existing} #{definition}"
      end
    end
    ${end}`;
function patchPodfile(contents) {
  if (contents.includes(begin) && contents.includes(end)) return contents;
  if (contents.includes(begin) || contents.includes(end)) throw new Error('Incomplete ADHDMaxx Worklets Podfile patch');
  const anchor = /^ {4}react_native_post_install\(\r?\n[\s\S]*?^ {4}\)[ \t]*(?=\r?$)/gm;
  if ([...contents.matchAll(anchor)].length !== 1 || !/^ {2}post_install do \|installer\|[ \t]*\r?$/m.test(contents)) {
    throw new Error('Expo Podfile post_install changed; review the Worklets adapter workaround');
  }
  const lineEnding = contents.includes('\r\n') ? '\r\n' : '\n';
  return contents.replace(anchor, (match) => match + lineEnding + block.replace(/\n/g, lineEnding));
}
function withWorkletsApiTarget(config) {
  return withPodfile(config, (mod) => {
    mod.modResults.contents = patchPodfile(mod.modResults.contents);
    return mod;
  });
}
module.exports = withWorkletsApiTarget;
module.exports.patchPodfile = patchPodfile;
