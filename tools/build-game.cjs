#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/manifest.json'), 'utf8'));
const generated = Buffer.concat(manifest.parts.map(p => fs.readFileSync(path.join(root,p.path))));
const target = path.join(root, manifest.entry);
if (process.argv.includes('--check')) {
  if (!fs.existsSync(target) || !fs.readFileSync(target).equals(generated)) {
    console.error('index.html differs from src. Reconcile changes before building; do not overwrite concurrent edits.');
    process.exitCode = 1;
  } else console.log('OK: index.html matches source byte-for-byte (' + generated.length + ' bytes).');
} else if (process.argv.includes('--write')) {
  fs.writeFileSync(target, generated);
  console.log('Built ' + manifest.entry + ' (' + generated.length + ' bytes).');
} else {
  console.error('Usage: node tools/build-game.cjs --check | --write');
  process.exitCode = 2;
}
