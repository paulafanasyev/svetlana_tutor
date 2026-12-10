import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const webRoot = process.cwd();
const cliRoot = resolve(webRoot, 'node_modules/@capacitor/cli');
const cliPackagePath = resolve(cliRoot, 'package.json');
const requireFromCli = createRequire(cliPackagePath);
const tarPackagePath = requireFromCli.resolve('tar/package.json');
const templatePath = resolve(webRoot, 'node_modules/@capacitor/cli/dist/util/template.js');

const cliPackage = JSON.parse(readFileSync(cliPackagePath, 'utf8'));
const tarPackage = JSON.parse(readFileSync(tarPackagePath, 'utf8'));
const tarVersion = tarPackage.version.split('.').map(Number);
const hasSecurityFix = tarVersion[0] > 7 || (tarVersion[0] === 7 && (tarVersion[1] > 5 || (tarVersion[1] === 5 && tarVersion[2] >= 3)));
if (!hasSecurityFix) {
  throw new Error(`Refusing to patch Capacitor against vulnerable tar ${tarPackage.version}; require tar >=7.5.3.`);
}

const tarModule = requireFromCli('tar');
if (typeof tarModule.extract !== 'function') {
  throw new Error(`tar ${tarPackage.version} does not expose the named extract API required by this compatibility patch.`);
}

let source = readFileSync(templatePath, 'utf8');
const legacyImport = 'const tar_1 = tslib_1.__importDefault(require("tar"));';
const namedImport = 'const tar_1 = require("tar");';
const legacyCall = 'await tar_1.default.extract({ file: src, cwd: dir });';
const namedCall = 'await tar_1.extract({ file: src, cwd: dir });';

if (source.includes(namedImport) && source.includes(namedCall)) {
  console.log(`Capacitor CLI ${cliPackage.version} already uses the named tar.extract API.`);
} else {
  if (!cliPackage.version.startsWith('6.')) {
    throw new Error(`Unexpected @capacitor/cli ${cliPackage.version}; review its tar import before applying this v6 patch.`);
  }
  if (source.split(legacyImport).length !== 2 || source.split(legacyCall).length !== 2) {
    throw new Error(`Unexpected @capacitor/cli ${cliPackage.version} template.js; refusing to apply a partial compatibility patch.`);
  }
  source = source.replace(legacyImport, namedImport).replace(legacyCall, namedCall);
  writeFileSync(templatePath, source, 'utf8');
  console.log(`Patched Capacitor CLI ${cliPackage.version} to use tar ${tarPackage.version}'s named extract API.`);
}
