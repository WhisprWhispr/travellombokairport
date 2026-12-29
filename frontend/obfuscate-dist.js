import fs from 'fs';
import path from 'path';
import JavaScriptObfuscator from 'javascript-obfuscator';

const assetsDir = path.resolve(import.meta.dirname, 'dist', 'assets');

if (fs.existsSync(assetsDir)) {
  const files = fs.readdirSync(assetsDir).filter(f => f.endsWith('.js') && !f.includes('modulepreload-polyfill'));
  console.log(`Obfuscating ${files.length} JS bundle(s) in dist/assets...`);

  for (const file of files) {
    const filePath = path.join(assetsDir, file);
    const code = fs.readFileSync(filePath, 'utf-8');

    const obfuscated = JavaScriptObfuscator.obfuscate(code, {
      compact: true,
      controlFlowFlattening: false,
      deadCodeInjection: false,
      debugProtection: false,
      disableConsoleOutput: false,
      identifierNamesGenerator: 'hexadecimal',
      renameGlobals: false,
      selfDefending: false,
      splitStrings: false,
      stringArray: true,
      stringArrayEncoding: ['base64'],
      stringArrayThreshold: 0.4,
      target: 'browser',
      unicodeEscapeSequence: false
    });

    fs.writeFileSync(filePath, obfuscated.getObfuscatedCode(), 'utf-8');
  }
  console.log('JS bundle obfuscation completed safely.');
}
