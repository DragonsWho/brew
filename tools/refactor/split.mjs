#!/usr/bin/env node
// Splits one big TS module into several by a declarative map, moving whole top-level
// declarations verbatim. The original file becomes a barrel that re-exports exactly what it
// exported before, so importers do not change.
//
//   node split.mjs --file <path/store.svelte.ts> --map <map.json> [--dry]
//
// map.json: { "modules": { "<relative/module/path without ext>": ["declName", ...], ... } }
// Names missing from the file are ignored (one map serves the editor and the viewer copies).
// Every top-level declaration of the file must be mapped. A statement that declares nothing
// (e.g. `rowMap.set(...)`) goes with the declaration before it.
// Refuses to split if a `let` would be reassigned from another module (ES imports are read-only).
// Fix for that: list such lets in map.lift = { "object": "rt", "module": "state/runtime", "names": [...] }.
// They become properties of one exported object, and every reference `x` becomes `rt.x`
// (resolved by symbol, not by text). Same runtime semantics, one mechanical rename.

import fs from 'node:fs';
import path from 'node:path';
import { Project, SyntaxKind, Node } from 'ts-morph';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
const file = path.resolve(opt('file'));
const map = JSON.parse(fs.readFileSync(path.resolve(opt('map')), 'utf8'));
const dry = argv.includes('--dry');
const baseDir = path.dirname(file);

const project = new Project({ compilerOptions: { allowJs: true, target: 99, module: 99 }, skipAddingFilesFromTsConfig: true });
const sf = project.addSourceFileAtPath(file);

// ---- lift shared mutable lets into one object ----
if (map.lift) {
  // Collect all edits first, apply them to the text from the end, re-parse once.
  const { object, module: liftModule, names } = map.lift;
  const edits = []; // { start, end, text }
  const props = [];
  let anchorPos = Infinity;
  for (const name of names) {
    const decl = sf.getVariableDeclaration(name);
    if (!decl) continue;
    const st = decl.getVariableStatement();
    if (st.getDeclarationKind() !== 'let' || st.getDeclarations().length !== 1) throw new Error(`lift: ${name} is not a single let`);
    const declStart = decl.getNameNode().getStart();
    for (const ref of decl.getNameNode().findReferencesAsNodes()) {
      if (ref.getSourceFile() !== sf || ref.getStart() === declStart) continue;
      const rp = ref.getParent();
      if (Node.isShorthandPropertyAssignment(rp)) edits.push({ start: rp.getStart(), end: rp.getEnd(), text: `${name}: ${object}.${name}` });
      else edits.push({ start: ref.getStart(), end: ref.getEnd(), text: `${object}.${name}` });
    }
    const init = decl.getInitializer()?.getText();
    const type = decl.getTypeNode()?.getText();
    props.push(`    ${name}: ${init ?? 'undefined'}${type ? ` as ${type}` : init ? '' : ' as any'},`);
    anchorPos = Math.min(anchorPos, st.getStart());
    edits.push({ start: st.getStart(), end: st.getEnd(), text: '' });
  }
  if (props.length) {
    edits.push({ start: anchorPos, end: anchorPos, text: `export const ${object} = {\n${props.join('\n')}\n};\n`, first: true });
    edits.sort((a, b) => b.start - a.start || (a.first ? 1 : -1));
    let text = sf.getFullText();
    for (const e of edits) text = text.slice(0, e.start) + e.text + text.slice(e.end);
    sf.replaceWithText(text);
    (map.modules[liftModule] ||= []).push(object);
    console.log(`lifted into ${object}: ${props.length} lets, ${edits.length - props.length * 1 - 1} references rewritten`);
  }
}

const nameToModule = new Map();
for (const [mod, names] of Object.entries(map.modules)) for (const n of names) {
  if (nameToModule.has(n)) throw new Error(`map: ${n} listed twice`);
  nameToModule.set(n, mod);
}

// ---- imports of the original file ----
const importOf = new Map(); // local name -> { spec, kind: named|default|namespace, imported, typeOnly }
for (const imp of sf.getImportDeclarations()) {
  const spec = imp.getModuleSpecifierValue();
  const declTypeOnly = imp.isTypeOnly();
  const def = imp.getDefaultImport();
  if (def) importOf.set(def.getText(), { spec, kind: 'default', typeOnly: declTypeOnly });
  const ns = imp.getNamespaceImport();
  if (ns) importOf.set(ns.getText(), { spec, kind: 'namespace', typeOnly: declTypeOnly });
  for (const ni of imp.getNamedImports()) {
    const local = (ni.getAliasNode() || ni.getNameNode()).getText();
    importOf.set(local, { spec, kind: 'named', imported: ni.getNameNode().getText(), typeOnly: declTypeOnly || ni.isTypeOnly() });
  }
}

// ---- top-level statements ----
function declaredNames(st) {
  if (Node.isVariableStatement(st)) return st.getDeclarations().map((d) => d.getName());
  if (Node.isFunctionDeclaration(st) || Node.isClassDeclaration(st) || Node.isInterfaceDeclaration(st) || Node.isTypeAliasDeclaration(st) || Node.isEnumDeclaration(st)) return [st.getName()];
  return [];
}
const units = []; // { st, names, module, exported }
const declUnit = new Map(); // name -> unit
const errors = [];
for (const st of sf.getStatements()) {
  if (Node.isImportDeclaration(st)) continue;
  const names = declaredNames(st);
  if (!names.length) {
    const prev = units[units.length - 1];
    if (!prev) { errors.push(`line ${st.getStartLineNumber()}: statement before any declaration`); continue; }
    units.push({ st, names: [], module: prev.module, exported: false, attached: true });
    console.warn(`warning: line ${st.getStartLineNumber()} declares nothing (${st.getText().slice(0, 60)}…); attached to ${prev.module} – move it by hand if it belongs elsewhere`);
    continue;
  }
  const mods = new Set(names.map((n) => nameToModule.get(n)));
  if (mods.has(undefined)) { errors.push(`line ${st.getStartLineNumber()}: unmapped ${names.filter((n) => !nameToModule.has(n)).join(', ')}`); continue; }
  if (mods.size > 1) { errors.push(`line ${st.getStartLineNumber()}: ${names.join(', ')} map to different modules`); continue; }
  const exported = Node.isVariableStatement(st) || Node.isFunctionDeclaration(st) || Node.isClassDeclaration(st) || Node.isInterfaceDeclaration(st) || Node.isTypeAliasDeclaration(st) || Node.isEnumDeclaration(st) ? st.isExported() : false;
  const u = { st, names, module: [...mods][0], exported };
  units.push(u);
  for (const n of names) declUnit.set(n, u);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

// ---- references: resolve identifiers to top-level declarations or imports ----
const topNodes = new Set(units.map((u) => u.st));
function topStatementOf(node) {
  let n = node;
  while (n && !topNodes.has(n)) n = n.getParent();
  return n;
}
const deps = new Map(); // module -> Map(name -> 'value'|'type')
const extUse = new Map(); // module -> Map(localName -> typeOnly bool (true only if every use is a type))
const letWrites = []; // { name, from }
const letNames = new Set();
for (const u of units) if (Node.isVariableStatement(u.st) && u.st.getDeclarationKind() === 'let') u.names.forEach((n) => letNames.add(n));

function isTypePosition(id) {
  const p = id.getParent();
  return Node.isTypeReference(p) || Node.isExpressionWithTypeArguments(p) && Node.isHeritageClause(p.getParent()) && p.getParent().getToken() === SyntaxKind.ImplementsKeyword || Node.isTypeQuery(p) || Node.isQualifiedName(p);
}

for (const u of units) {
  const m = u.module;
  if (!deps.has(m)) deps.set(m, new Map());
  if (!extUse.has(m)) extUse.set(m, new Map());
  for (const id of u.st.getDescendantsOfKind(SyntaxKind.Identifier)) {
    const name = id.getText();
    const p = id.getParent();
    // property names are not references
    if ((Node.isPropertyAccessExpression(p) && p.getNameNode() === id) || (Node.isPropertyAssignment(p) && p.getNameNode() === id) || (Node.isPropertySignature(p) && p.getNameNode() === id) || (Node.isMethodDeclaration(p) && p.getNameNode() === id) || (Node.isPropertyDeclaration(p) && p.getNameNode() === id) || (Node.isQualifiedName(p) && p.getRight() === id) || (Node.isBindingElement(p) && p.getPropertyNameNode() === id) || Node.isLabeledStatement(p) || Node.isBreakStatement(p) || Node.isContinueStatement(p)) continue;
    let sym = id.getSymbol();
    if (Node.isShorthandPropertyAssignment(p)) sym = p.getValueSymbol() || sym; // `{ app }` refers to the variable
    if (!sym) continue;
    for (const d of sym.getDeclarations()) {
      if (d.getSourceFile() !== sf) continue;
      if (Node.isImportSpecifier(d) || Node.isImportClause(d) || Node.isNamespaceImport(d)) {
        const typeOnly = isTypePosition(id);
        const prev = extUse.get(m).get(name);
        extUse.get(m).set(name, prev === undefined ? typeOnly : prev && typeOnly);
        continue;
      }
      const top = topStatementOf(d);
      if (!top) continue;
      // only top-level declarations themselves, not locals inside them
      const owner = units.find((x) => x.st === top);
      if (!owner || !owner.names.includes(name)) continue;
      const declNode = Node.isVariableDeclaration(d) ? d.getVariableStatement() : d;
      if (declNode !== top) continue;
      if (owner.module !== m) {
        const typeOnly = isTypePosition(id);
        const prev = deps.get(m).get(name);
        deps.get(m).set(name, prev === undefined ? (typeOnly ? 'type' : 'value') : prev === 'type' && typeOnly ? 'type' : 'value');
        if (letNames.has(name)) {
          const ASSIGN = ['=', '+=', '-=', '*=', '/=', '%=', '**=', '||=', '&&=', '??=', '|=', '&=', '^=', '<<=', '>>=', '>>>='];
          const isWrite = (Node.isBinaryExpression(p) && p.getLeft() === id && ASSIGN.includes(p.getOperatorToken().getText()))
            || ((Node.isPrefixUnaryExpression(p) || Node.isPostfixUnaryExpression(p)) && [SyntaxKind.PlusPlusToken, SyntaxKind.MinusMinusToken].includes(p.getOperatorToken()));
          if (isWrite) letWrites.push(`${name} (declared in ${owner.module}) is reassigned in ${m} at line ${id.getStartLineNumber()}`);
        }
      }
    }
  }
}
if (letWrites.length) { console.error('cross-module writes to let bindings:\n  ' + [...new Set(letWrites)].join('\n  ')); process.exit(1); }

// ---- which names must become exported ----
const needExport = new Set();
for (const [, names] of deps) for (const n of names.keys()) needExport.add(n);

// ---- emit ----
const order = [...new Set(units.map((u) => u.module))];
const fileOf = new Map();
for (const m of order) {
  const body = units.filter((u) => u.module === m).map((u) => u.st.getText()).join('\n');
  const svelte = /\$(state|derived|effect)\b/.test(body);
  fileOf.set(m, { svelte, path: path.join(baseDir, m + (svelte ? '.svelte.ts' : '.ts')), importPath: m + (svelte ? '.svelte' : '') });
}
function relSpec(fromModule, toImportPath) {
  let r = path.relative(path.dirname(path.join(baseDir, fromModule)), path.join(baseDir, toImportPath));
  if (!r.startsWith('.')) r = './' + r;
  return r;
}
function relExternal(fromModule, spec) {
  if (!spec.startsWith('.')) return spec;
  return relSpec(fromModule, path.relative(baseDir, path.resolve(baseDir, spec)));
}

const outputs = [];
for (const m of order) {
  const lines = [];
  // external imports grouped per spec, in original order
  const bySpec = new Map();
  for (const [local, typeOnly] of extUse.get(m) || []) {
    const imp = importOf.get(local);
    if (!imp) continue;
    if (!bySpec.has(imp.spec)) bySpec.set(imp.spec, { def: null, ns: null, named: [] });
    const g = bySpec.get(imp.spec);
    if (imp.kind === 'default') g.def = local;
    else if (imp.kind === 'namespace') g.ns = local;
    else g.named.push({ local, imported: imp.imported, typeOnly: typeOnly || imp.typeOnly });
  }
  const specOrder = [...new Set([...importOf.values()].map((i) => i.spec))];
  for (const spec of specOrder) {
    const g = bySpec.get(spec);
    if (!g) continue;
    const s = relExternal(m, spec);
    const named = g.named.map((n) => (n.typeOnly ? 'type ' : '') + (n.imported !== n.local ? `${n.imported} as ${n.local}` : n.local));
    if (g.ns) lines.push(`import * as ${g.ns} from '${s}';`);
    if (g.def && named.length) lines.push(`import ${g.def}, { ${named.join(', ')} } from '${s}';`);
    else if (g.def) lines.push(`import ${g.def} from '${s}';`);
    else if (named.length) lines.push(`import { ${named.join(', ')} } from '${s}';`);
  }
  // sibling imports
  const byMod = new Map();
  for (const [name, kind] of deps.get(m) || []) {
    const tm = declUnit.get(name).module;
    if (!byMod.has(tm)) byMod.set(tm, []);
    byMod.get(tm).push((kind === 'type' ? 'type ' : '') + name);
  }
  for (const tm of order) if (byMod.has(tm)) lines.push(`import { ${byMod.get(tm).join(', ')} } from '${relSpec(m, fileOf.get(tm).importPath)}';`);
  const body = [];
  for (const u of units.filter((x) => x.module === m)) {
    let text = u.st.getText();
    if (!u.exported && u.names.some((n) => needExport.has(n))) text = 'export ' + text;
    body.push(text);
  }
  outputs.push({ path: fileOf.get(m).path, text: (lines.length ? lines.join('\n') + '\n\n' : '') + body.join('\n') + '\n' });
}

// barrel
const barrel = ['// Barrel: this file used to hold everything. The code now lives in the modules below;', '// importers keep importing from here. See docs/map.md.'];
for (const m of order) {
  const names = units.filter((u) => u.module === m && u.exported).flatMap((u) => u.names);
  if (!names.length) continue;
  const typeNames = new Set(units.filter((u) => u.module === m && u.exported && (Node.isInterfaceDeclaration(u.st) || Node.isTypeAliasDeclaration(u.st))).flatMap((u) => u.names));
  barrel.push(`export { ${names.map((n) => (typeNames.has(n) ? 'type ' : '') + n).join(', ')} } from '${relSpec('x', fileOf.get(m).importPath)}';`);
}
outputs.push({ path: file, text: barrel.join('\n') + '\n' });

const report = order.map((m) => `${String(units.filter((u) => u.module === m).reduce((s, u) => s + u.st.getEndLineNumber() - u.st.getStartLineNumber() + 1, 0)).padStart(6)}  ${path.relative(baseDir, fileOf.get(m).path)}`);
console.log(report.join('\n'));
console.log(`newly exported: ${[...needExport].filter((n) => !declUnit.get(n).exported).length}`);
if (dry) process.exit(0);
for (const o of outputs) {
  fs.mkdirSync(path.dirname(o.path), { recursive: true });
  if (o.path !== file && fs.existsSync(o.path)) throw new Error(`refusing to overwrite ${o.path}`);
}
for (const o of outputs) fs.writeFileSync(o.path, o.text);
console.log(`wrote ${outputs.length - 1} modules + barrel`);
