// S66: App Intents are only reliably found in the app target, so the Swift file is added there.
const { copyFileSync } = require('node:fs');
const { join } = require('node:path');
const { IOSConfig, withXcodeProject } = require('expo/config-plugins');

module.exports = (config) =>
  withXcodeProject(config, (mod) => {
    const { projectRoot, platformProjectRoot, projectName } = mod.modRequest;
    for (const name of ['ScriptIntents.swift', 'HeadlessScript.swift']) {
      const file = `${projectName}/${name}`;
      copyFileSync(join(projectRoot, 'plugins/shortcuts', name), join(platformProjectRoot, file));
      if (!mod.modResults.hasFile(file)) IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath: file, groupName: projectName, project: mod.modResults });
    }
    return mod;
  });
