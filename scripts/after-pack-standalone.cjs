const fs = require('node:fs');
const path = require('node:path');

/**
 * electron-builder strips nested node_modules from extraResources by default.
 * Copy .next/standalone/node_modules intact into the packaged resources/standalone/node_modules
 * on both Windows/Linux and macOS (.app/Contents/Resources).
 */
exports.default = async function afterPack(context) {
  const projectDir = context.packager.projectDir;
  const srcNodeModules = path.join(projectDir, '.next', 'standalone', 'node_modules');
  if (!fs.existsSync(srcNodeModules)) {
    throw new Error(`Missing standalone node_modules at ${srcNodeModules}`);
  }

  const isMac = context.electronPlatformName === 'darwin';
  const resourcesDir = isMac
    ? path.join(
        context.appOutDir,
        `${context.packager.appInfo.productFilename}.app`,
        'Contents',
        'Resources'
      )
    : path.join(context.appOutDir, 'resources');

  const destNodeModules = path.join(resourcesDir, 'standalone', 'node_modules');
  console.log(`[afterPack] Copying standalone node_modules -> ${destNodeModules}`);
  fs.cpSync(srcNodeModules, destNodeModules, { recursive: true, force: true, dereference: true });
};
