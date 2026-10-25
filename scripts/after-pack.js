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
  }
};
