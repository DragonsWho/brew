#!/usr/bin/env node
// Moves files that are byte-identical in both apps (ICCPlus/src/lib, ICCPlus_Viewer/src/lib) into one
// shared copy under core/ (alias $core), and rewrites every import that pointed at them.
// A file moves only if everything it imports from $lib (or relatively) moves too, so core/ never
// depends on an app. Only import specifiers change; file contents are otherwise untouched.
//
//   node tools/refactor/to-core.mjs [--dry]

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const APPS = { editor: path.join(ROOT, 'ICCPlus/src'), viewer: path.join(ROOT, 'ICCPlus_Viewer/src') };
const CORE = path.join(ROOT, 'core');
const dry = process.argv.includes('--dry');
const EXT = ['', '.ts', '.js', '.svelte', '/index.ts', '/index.js'];

function* walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
const IMPORT_RE = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"]+)\2/g;

function resolveFile(fromFile, spec, libRoot) {
  let base;
  if (spec === '$lib' || spec.startsWith('$lib/')) base = path.join(libRoot, spec.slice(4));
  else if (spec === '$core' || spec.startsWith('$core/')) base = path.join(CORE, spec.slice(5));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec);
  else return null;
  for (const e of EXT) { const f = base + e; if (fs.existsSync(f) && fs.statSync(f).isFile()) return f; }
  if (base.endsWith('.js')) { const f = base.slice(0, -3) + '.ts'; if (fs.existsSync(f)) return f; } // TS-style `./x.js` for x.ts
  return undefined; // unresolved local import
}

// 1. identical files (relative to src/lib)
const libE = path.join(APPS.editor, 'lib'), libV = path.join(APPS.viewer, 'lib');
const identical = new Set();
for (const f of walk(libE)) {
  const rel = path.relative(libE, f);
  const g = path.join(libV, rel);
  if (fs.existsSync(g) && fs.readFileSync(f).equals(fs.readFileSync(g))) identical.add(rel);
}
// 2. closure: drop files that import a non-moving local file
const depsOf = (rel) => {
  const f = path.join(libE, rel);
  if (!/\.(ts|js|svelte)$/.test(f)) return [];
  const out = [];
  for (const m of fs.readFileSync(f, 'utf8').matchAll(IMPORT_RE)) {
    const r = resolveFile(f, m[3], libE);
    if (r === null) continue;
    if (r === undefined) { out.push('?' + m[3]); continue; }
    out.push(path.relative(libE, r));
  }
  return out;
};
let changed = true;
while (changed) {
  changed = false;
  for (const rel of [...identical]) {
    if (depsOf(rel).some((d) => d.startsWith('?') || d.startsWith('..') || !identical.has(d))) { identical.delete(rel); changed = true; }
  }
}
const moving = [...identical].sort();
const skipped = [];
for (const f of walk(libE)) { const rel = path.relative(libE, f); const g = path.join(libV, rel); if (fs.existsSync(g) && !identical.has(rel) && fs.readFileSync(f).equals(fs.readFileSync(g))) skipped.push(rel); }
console.log(`moving ${moving.length} identical files to core/; identical but held back (depend on app code): ${skipped.length}`);
for (const s of skipped) console.log('  held: ' + s + ' -> ' + depsOf(s).filter((d) => d.startsWith('?') || !identical.has(d)).join(', '));
if (dry) { console.log(moving.map((m) => '  ' + m).join('\n')); process.exit(0); }

// 3. rewrite imports in every source file (both apps) that point at a moving file
const movingAbs = new Map(); // abs path in either app -> rel
for (const rel of moving) { movingAbs.set(path.join(libE, rel), rel); movingAbs.set(path.join(libV, rel), rel); }
let rewrites = 0;
for (const [app, src] of Object.entries(APPS)) {
  const lib = path.join(src, 'lib');
  for (const f of walk(src)) {
    if (!/\.(ts|js|svelte)$/.test(f)) continue;
    const relSelf = path.relative(lib, f);
    const selfMoves = !relSelf.startsWith('..') && identical.has(relSelf);
    const text = fs.readFileSync(f, 'utf8');
    const out = text.replace(IMPORT_RE, (all, kw, q, spec) => {
      const r = resolveFile(f, spec, lib);
      if (!r || !movingAbs.has(r)) return all;
      if (selfMoves && spec.startsWith('.')) return all; // relative import between core files stays valid
      rewrites++;
      // keep the original extension style: `.svelte`, `.svelte.ts` imported as `.svelte`
      let target = movingAbs.get(r);
      if (!/\.ts$/.test(spec) && /\.ts$/.test(target)) target = target.replace(/\.ts$/, '');
      return `${kw}${q}${selfMoves ? relFromCore(relSelf, target) : '$core/' + target.split(path.sep).join('/')}${q}`;
    });
    if (out !== text) fs.writeFileSync(f, out);
  }
}
function relFromCore(fromRel, toRel) {
  let r = path.relative(path.dirname(fromRel), toRel).split(path.sep).join('/');
  return r.startsWith('.') ? r : './' + r;
}
// 4. move: editor copy -> core/, viewer copy removed
for (const rel of moving) {
  const dst = path.join(CORE, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  execFileSync('git', ['mv', path.join(libE, rel), dst], { cwd: ROOT });
  execFileSync('git', ['rm', '-qf', path.join(libV, rel)], { cwd: ROOT });
}
console.log(`moved ${moving.length} files, rewrote ${rewrites} import specifiers`);
