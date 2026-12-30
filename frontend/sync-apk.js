import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const flutterDir = path.resolve(__dirname, '../travel_lombok_airport/build/app/outputs/flutter-apk');
const candidates = [
  path.join(flutterDir, 'app-arm64-v8a-release.apk'),
  path.join(flutterDir, 'Travel Lombok Airport.apk'),
];
const destDir = path.resolve(__dirname, 'public/downloads');
const destFile = path.join(destDir, 'Travel Lombok Airport.apk');

const srcFile = candidates.find((p) => fs.existsSync(p));
if (srcFile) {
  fs.mkdirSync(destDir, { recursive: true });
  const srcStat = fs.statSync(srcFile);
  const destExists = fs.existsSync(destFile);
  const destStat = destExists ? fs.statSync(destFile) : null;
  if (!destExists || srcStat.size !== destStat.size || srcStat.mtimeMs > destStat.mtimeMs) {
    fs.copyFileSync(srcFile, destFile);
    console.log(`Synced latest APK (${(srcStat.size / (1024 * 1024)).toFixed(2)} MB) -> public/downloads/Travel Lombok Airport.apk`);
  } else {
    console.log('APK in public/downloads/Travel Lombok Airport.apk is already up to date.');
  }
} else {
  console.log('No local Flutter release APK found; keeping existing public/downloads/Travel Lombok Airport.apk.');
}
