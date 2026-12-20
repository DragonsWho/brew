#!/usr/bin/env node
// Packs our built viewer into the two archives the editor ships with a project export
// ("Save with viewer": app.viewerConfig.useLocalViewer picks one, see creator/AppSaveLoad.svelte):
//   ICCPlus/public/web_viewer.zip   <- ICCPlus_Viewer/dist        (without local/ and .vite/)
//   ICCPlus/public/local_viewer.zip <- ICCPlus_Viewer/dist/local
// Upstream committed these as prebuilt binaries; we build them from our viewer (known-issues #4).
// Deterministic: sorted entries, fixed timestamps, so the same viewer build gives the same bytes.
//
//   node tools/build/viewer-zips.mjs           # pack (the viewer's `npm run build` runs this last)
//   node tools/build/viewer-zips.mjs --check   # exit 1 if the archives are missing (editor prebuild)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'ICCPlus_Viewer/dist');
const OUT = path.join(ROOT, 'ICCPlus/public');
const TARGETS = [
  { zip: 'web_viewer.zip', dir: DIST, skip: ['local', '.vite'] },
  { zip: 'local_viewer.zip', dir: path.join(DIST, 'local'), skip: [] },
];

if (process.argv.includes('--check')) {
  const missing = TARGETS.filter((t) => !fs.existsSync(path.join(OUT, t.zip))).map((t) => t.zip);
  if (missing.length) {
    console.error(`missing ${missing.join(', ')} in ICCPlus/public: build the viewer first (npm run build -w ICCPlus_Viewer)`);
    process.exit(1);
  }
  process.exit(0);
}

const JSZip = createRequire(path.join(ROOT, 'ICCPlus/package.json'))('jszip');
const DATE = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));

function files(dir, skip, base = dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    const rel = path.relative(base, p).split(path.sep).join('/');
    if (skip.includes(rel)) continue;
    if (e.isDirectory()) out.push(...files(p, skip, base));
    else out.push({ rel, p });
  }
  return out;
}

for (const t of TARGETS) {
  if (!fs.existsSync(path.join(t.dir, 'index.html'))) { console.error(`no viewer build at ${path.relative(ROOT, t.dir)}`); process.exit(1); }
  const zip = new JSZip();
  const list = files(t.dir, t.skip);
  for (const f of list) zip.file(f.rel, fs.readFileSync(f.p), { date: DATE, createFolders: false });
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 }, platform: 'UNIX' });
  fs.writeFileSync(path.join(OUT, t.zip), buf);
  console.log(`${t.zip}: ${list.length} files, ${(buf.length / 1e6).toFixed(2)} MB`);
}
