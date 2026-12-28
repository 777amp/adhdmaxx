// S66: App Intents are only reliably found in the app target, so the Swift file is added there.
const { copyFileSync } = require('node:fs');
const { join } = require('node:path');
const { IOSConfig, withXcodeProject } = require('expo/config-plugins');

module.exports = (config) =>
  withXcodeProject(config, (mod) => {
    const { projectRoot, platformProjectRoot, projectName } = mod.modRequest;
    const file = `${projectName}/ScriptIntents.swift`;
    copyFileSync(join(projectRoot, 'plugins/shortcuts/ScriptIntents.swift'), join(platformProjectRoot, file));
    if (!mod.modResults.hasFile(file)) IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath: file, groupName: projectName, project: mod.modResults });
    return mod;
  });
