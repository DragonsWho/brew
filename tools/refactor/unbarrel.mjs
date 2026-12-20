#!/usr/bin/env node
// Rewrites imports from a barrel file into direct imports from the modules it re-exports.
// Only import lines change. Works on .ts and .svelte files (imports are found by text: an
// import statement has the same shape inside a <script> block).
//
//   node unbarrel.mjs --barrel <app>/src/lib/store/store.svelte.ts --src <app>/src [--alias '$lib=<app>/src/lib'] [--remove] [--dry]
//
// --remove deletes the barrel when no importer is left.

import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
const barrel = path.resolve(opt('barrel'));
const srcDir = path.resolve(opt('src'));
const dry = argv.includes('--dry');
const [aliasName, aliasPath] = (opt('alias') || `$lib=${path.join(srcDir, 'lib')}`).split('=');
const aliasRoot = path.resolve(aliasPath);
const barrelDir = path.dirname(barrel);
const barrelNoExt = barrel.replace(/\.ts$/, '');

// name -> absolute module path without extension
const where = new Map();
const isType = new Set();
for (const m of fs.readFileSync(barrel, 'utf8').matchAll(/export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
  const target = path.resolve(barrelDir, m[2]);
  for (let n of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
    if (n.startsWith('type ')) { n = n.slice(5).trim(); isType.add(n); }
    where.set(n, target);
  }
}
if (!where.size) throw new Error('barrel has no `export { } from` lines');

function resolveSpec(fromFile, spec) {
  let abs;
  if (spec === aliasName || spec.startsWith(aliasName + '/')) abs = path.join(aliasRoot, spec.slice(aliasName.length));
  else if (spec.startsWith('.')) abs = path.resolve(path.dirname(fromFile), spec);
  else return null;
  return abs.replace(/\.ts$/, '');
}
function specFor(fromFile, targetAbs, aliasStyle) {
  if (aliasStyle && targetAbs.startsWith(aliasRoot + path.sep)) return aliasName + '/' + path.relative(aliasRoot, targetAbs).split(path.sep).join('/');
  let r = path.relative(path.dirname(fromFile), targetAbs).split(path.sep).join('/');
  if (!r.startsWith('.')) r = './' + r;
  return r;
}

function* walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') yield* walk(p); }
    else if (/\.(ts|svelte|js)$/.test(e.name)) yield p;
  }
}

const RE = /^([ \t]*)import\s+(type\s+)?\{([^}]*)\}\s*from\s*(['"])([^'"]+)\4(\s*;)?/gm;
let files = 0, stmts = 0;
const missing = [];
let left = 0;
for (const file of walk(srcDir)) {
  if (file === barrel) continue;
  const text = fs.readFileSync(file, 'utf8');
  let changed = false;
  const out = text.replace(RE, (all, indent, typeKw, names, q, spec, semi) => {
    if (resolveSpec(file, spec) !== barrelNoExt) return all;
    const groups = new Map();
    for (const raw of names.split(',').map((s) => s.trim()).filter(Boolean)) {
      const bare = raw.replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim();
      const target = where.get(bare);
      if (!target) { missing.push(`${path.relative(srcDir, file)}: ${bare}`); return all; }
      if (!groups.has(target)) groups.set(target, []);
      groups.get(target).push(raw);
    }
    changed = true;
    stmts++;
    const alias = spec.startsWith(aliasName);
    return [...groups].map(([target, list]) => `${indent}import ${typeKw || ''}{ ${list.join(', ')} } from ${q}${specFor(file, target, alias)}${q}${semi || ''}`).join('\n');
  });
  if (changed) { files++; if (!dry) fs.writeFileSync(file, out); }
  // count remaining importers of the barrel (any import form)
  for (const m of out.matchAll(/from\s*['"]([^'"]+)['"]/g)) if (resolveSpec(file, m[1]) === barrelNoExt) left++;
}
if (missing.length) { console.error('names not in barrel:\n  ' + missing.join('\n  ')); process.exit(1); }
console.log(`${dry ? '[dry] ' : ''}rewrote ${stmts} import statements in ${files} files; importers left: ${left}`);
if (argv.includes('--remove') && !dry) {
  if (left) { console.error('not removing the barrel: importers left'); process.exit(1); }
  fs.unlinkSync(barrel);
  console.log(`removed ${path.relative(process.cwd(), barrel)}`);
}
