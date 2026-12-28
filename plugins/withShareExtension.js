// S67: adds the share extension target. Deliberately no App Group or entitlements (SideStore free signing).
const { copyFileSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { withXcodeProject } = require('expo/config-plugins');

const NAME = 'ADHDMaxxShare';

const plist = (version, build) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleDisplayName</key><string>ADHDMaxx</string>
  <key>CFBundleName</key><string>$(PRODUCT_NAME)</string>
  <key>CFBundleIdentifier</key><string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
  <key>CFBundleExecutable</key><string>$(EXECUTABLE_NAME)</string>
  <key>CFBundlePackageType</key><string>XPC!</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundleShortVersionString</key><string>${version}</string>
  <key>CFBundleVersion</key><string>${build}</string>
  <key>NSExtension</key><dict>
    <key>NSExtensionPointIdentifier</key><string>com.apple.share-services</string>
    <key>NSExtensionPrincipalClass</key><string>$(PRODUCT_MODULE_NAME).ShareViewController</string>
    <key>NSExtensionAttributes</key><dict>
      <key>NSExtensionActivationRule</key><dict>
        <key>NSExtensionActivationSupportsText</key><true/>
        <key>NSExtensionActivationSupportsWebURLWithMaxCount</key><integer>1</integer>
      </dict>
    </dict>
  </dict>
</dict></plist>
`;

module.exports = (config) =>
  withXcodeProject(config, (mod) => {
    const { projectRoot, platformProjectRoot } = mod.modRequest;
    const project = mod.modResults;
    const folder = join(platformProjectRoot, NAME);
    mkdirSync(folder, { recursive: true });
    copyFileSync(join(projectRoot, 'plugins/share/ShareViewController.swift'), join(folder, 'ShareViewController.swift'));
    writeFileSync(join(folder, 'Info.plist'), plist(mod.version, mod.ios?.buildNumber ?? '1'));
    if (project.pbxTargetByName(NAME)) return mod;

    // xcode silently skips the app's dependency on the extension when these sections are missing.
    const objects = project.hash.project.objects;
    objects.PBXTargetDependency ??= {};
    objects.PBXContainerItemProxy ??= {};

    const bundle = `${mod.ios.bundleIdentifier}.share`;
    const target = project.addTarget(NAME, 'app_extension', NAME, bundle);
    project.addBuildPhase([`${NAME}/ShareViewController.swift`], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);

    const list = objects.XCConfigurationList[target.pbxNativeTarget.buildConfigurationList];
    for (const { value } of list.buildConfigurations) {
      Object.assign(objects.XCBuildConfiguration[value].buildSettings, {
        // The extension opens the app through UIApplication; fine when sideloaded, not for the App Store.
        APPLICATION_EXTENSION_API_ONLY: 'NO',
        CODE_SIGN_STYLE: 'Automatic',
        ENABLE_DEBUG_DYLIB: 'NO',
        GENERATE_INFOPLIST_FILE: 'NO',
        INFOPLIST_FILE: `"${NAME}/Info.plist"`,
        IPHONEOS_DEPLOYMENT_TARGET: objects.XCBuildConfiguration[value].buildSettings.IPHONEOS_DEPLOYMENT_TARGET ?? deploymentTarget(objects),
        PRODUCT_BUNDLE_IDENTIFIER: `"${bundle}"`,
        SKIP_INSTALL: 'YES',
        SWIFT_VERSION: '5.0',
        TARGETED_DEVICE_FAMILY: '1',
      });
    }
    return mod;
  });

const deploymentTarget = (objects) =>
  Object.values(objects.XCBuildConfiguration)
    .map((c) => c.buildSettings?.IPHONEOS_DEPLOYMENT_TARGET)
    .find(Boolean) ?? '16.4';
