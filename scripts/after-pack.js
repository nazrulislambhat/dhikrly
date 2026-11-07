const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

module.exports = async function (context) {
  const { appOutDir, electronPlatformName } = context;
  if (electronPlatformName === 'darwin') {
    const standaloneDir = path.join(appOutDir, 'Dhikrly.app', 'Contents', 'Resources', 'standalone');
    const sourceNodeModules = path.join(context.packager.projectDir, '.next', 'standalone', 'node_modules');
    const targetNodeModules = path.join(standaloneDir, 'node_modules');

    if (fs.existsSync(sourceNodeModules) && !fs.existsSync(targetNodeModules)) {
      console.log('Copying standalone node_modules into Dhikrly.app/Contents/Resources/standalone...');
      execSync(`cp -R "${sourceNodeModules}" "${targetNodeModules}"`);
    }

    // Also ensure .env and .env.local exist
    for (const envFile of ['.env', '.env.local']) {
      const srcEnv = path.join(context.packager.projectDir, envFile);
      const dstEnv = path.join(standaloneDir, envFile);
      if (fs.existsSync(srcEnv) && !fs.existsSync(dstEnv)) {
        fs.copyFileSync(srcEnv, dstEnv);
      }
    }

    // Re-sign the entire app bundle with an ad-hoc signature so macOS Gatekeeper
    // and Apple Silicon kernel accept the modified app bundle as valid on disk.
    const appPath = path.join(appOutDir, 'Dhikrly.app');
    console.log('Applying ad-hoc code signature to Dhikrly.app...');
    try {
      execSync(`codesign --force --deep -s - "${appPath}"`, { stdio: 'inherit' });
      console.log('✔ Successfully signed Dhikrly.app with valid ad-hoc signature');
    } catch (err) {
      console.error('Failed to ad-hoc sign Dhikrly.app:', err);
    }
  }
};
