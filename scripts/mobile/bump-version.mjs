#!/usr/bin/env node
/**
 * Bumps the Android app version in all three places checked by
 * lib/__guards/mobileRelease.test.ts:
 *   - mobile/pubspec.yaml
 *   - mobile/lib/core/config.dart
 *   - mobile/assets/whats_new.json
 *
 * Usage:
 *   node scripts/mobile/bump-version.mjs patch "Fixed something"
 *   node scripts/mobile/bump-version.mjs minor "Added something"
 *   node scripts/mobile/bump-version.mjs 1.15.0 "Added something"
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pubspecPath = path.join(root, 'mobile/pubspec.yaml');
const configPath = path.join(root, 'mobile/lib/core/config.dart');
const notesPath = path.join(root, 'mobile/assets/whats_new.json');

const target = process.argv[2] || 'patch';
const summary = process.argv[3] || 'Bug fixes and improvements';
const section = process.argv[4] || 'improved';

const pubspec = fs.readFileSync(pubspecPath, 'utf8');
const match = pubspec.match(/^version:\s*(\d+)\.(\d+)\.(\d+)\+(\d+)/m);
if (!match) {
  console.error('Could not parse version in mobile/pubspec.yaml');
  process.exit(1);
}

const [, majStr, minStr, patStr, buildStr] = match;
let nextVersion;
if (/^\d+\.\d+\.\d+$/.test(target)) {
  nextVersion = target;
} else if (target === 'major') {
  nextVersion = `${Number(majStr) + 1}.0.0`;
} else if (target === 'minor') {
  nextVersion = `${majStr}.${Number(minStr) + 1}.0`;
} else if (target === 'patch') {
  nextVersion = `${majStr}.${minStr}.${Number(patStr) + 1}`;
} else {
  console.error('Expected major, minor, patch, or x.y.z');
  process.exit(1);
}

const nextBuild = Number(buildStr) + 1;
const notes = JSON.parse(fs.readFileSync(notesPath, 'utf8'));
if (notes[0]?.version === nextVersion) {
  console.error(`Version ${nextVersion} already exists at top of mobile/assets/whats_new.json`);
  process.exit(1);
}

fs.writeFileSync(
  pubspecPath,
  pubspec.replace(/^version:\s*\d+\.\d+\.\d+\+\d+/m, `version: ${nextVersion}+${nextBuild}`),
);

const config = fs.readFileSync(configPath, 'utf8');
fs.writeFileSync(
  configPath,
  config.replace(/static const version = '\d+\.\d+\.\d+';/, `static const version = '${nextVersion}';`),
);

notes.unshift({
  version: nextVersion,
  [section]: [summary],
});
fs.writeFileSync(notesPath, `${JSON.stringify(notes, null, 2)}\n`);

console.log(`Bumped Android version to ${nextVersion}+${nextBuild}`);
