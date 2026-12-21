#!/usr/bin/env node
// Moves one markup fragment of a .svelte component into a new child component, verbatim.
// The fragment is replaced by <Child .../>; nothing else in the parent's markup changes.
//
//   node extract-component.mjs --file <Parent.svelte> --from <line> --to <line> --out <Child.svelte> [--dry]
//
// --from/--to: 1-based inclusive line range of whole top-level elements of the fragment.
// For each name the fragment uses from the parent's <script>:
//   - a script const/let/function used ONLY by the fragment moves into the child (declaration verbatim);
//   - otherwise it becomes a prop; `bind:x={name}` in the fragment makes it `$bindable()`.
// Imports the fragment uses are copied into the child; the parent keeps only imports it still uses.
// Prop types: copied from the parent's `$props()` type when the name is a parent prop, else from a
// type annotation on the declaration, else from `typeof` is impossible across files -> reported as
// `any` with a warning so a human can tighten it.
// Refuses: fragments that use `$$`, `<slot>`, or parent `{#snippet}`s defined outside the fragment.

import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : undefined; };
const file = path.resolve(opt('file'));
const from = Number(opt('from')), to = Number(opt('to'));
const out = path.resolve(opt('out'));
const dry = argv.includes('--dry');
const childName = path.basename(out, '.svelte');

const src = fs.readFileSync(file, 'utf8');
const lines = src.split('\n');
const sStart = lines.findIndex((l) => /^<script lang="ts">/.test(l));
const sEnd = lines.findIndex((l, i) => i > sStart && /^<\/script>/.test(l));
if (sStart < 0 || sEnd < 0) throw new Error('need one <script lang="ts"> block at column 0');
if (!(from - 1 < sStart && to - 1 < sStart) && !(from - 1 > sEnd)) throw new Error('range must be markup, outside <script>');
const frag = lines.slice(from - 1, to);
const fragText = frag.join('\n');
if (/\$\$|<slot\b/.test(fragText)) throw new Error('fragment uses $$ or <slot>');
const scriptLines = lines.slice(sStart + 1, sEnd);
const script = scriptLines.join('\n');
const markupRest = [...lines.slice(0, from - 1), ...lines.slice(to)].filter((_, i, a) => true);
const restMarkup = [...lines.slice(0, sStart), ...lines.slice(sEnd + 1)].join('\n').replace(fragText, '');

// identifiers in code positions of markup: tag names and inside {...}
function codeIds(markup) {
  const ids = new Set();
  for (const m of markup.matchAll(/<([A-Z][\w]*)(?:\.(\w+))?/g)) ids.add(m[1]);
  let depth = 0, buf = '';
  let q = null;
  for (let i = 0; i < markup.length; i++) {
    const c = markup[i];
    if (depth > 0) {
      if (q) { if (c === q && markup[i - 1] !== '\\') q = null; buf += c; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; buf += c; continue; }
      if (c === '{') depth++;
      if (c === '}') { depth--; if (depth === 0) { for (const t of strip(buf).match(/[A-Za-z_$][\w$]*/g) || []) ids.add(t); buf = ''; continue; } }
      buf += c;
    } else if (c === '{') { depth = 1; buf = ''; }
  }
  return ids;
}
// the {...} expressions of markup, outermost only
function codeSpans(markup) {
  const spans = [];
  let depth = 0, buf = '', q = null;
  for (let i = 0; i < markup.length; i++) {
    const c = markup[i];
    if (depth > 0) {
      if (q) { if (c === q && markup[i - 1] !== '\\') q = null; buf += c; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; buf += c; continue; }
      if (c === '{') depth++;
      if (c === '}') { depth--; if (depth === 0) { spans.push(buf); buf = ''; continue; } }
      buf += c;
    } else if (c === '{') { depth = 1; buf = ''; }
  }
  return spans;
}
// drop string contents and property accesses (`.name`) from an expression
function strip(expr) {
  return expr.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, "''").replace(/`(?:[^`\\]|\\.)*`/g, '``').replace(/\.\s*[A-Za-z_$][\w$]*/g, '').replace(/\b[A-Za-z_$][\w$]*\s*:/g, ':');
}
const usedByFrag = codeIds(fragText);
const usedByRestMarkup = codeIds(restMarkup);
// snippet params and each-block locals declared inside the fragment are local to it
const fragLocals = new Set();
for (const m of fragText.matchAll(/\{#each\s+[^}]*?\s+as\s+([^}]*?)\}/g)) for (const t of m[1].match(/[A-Za-z_$][\w$]*/g) || []) fragLocals.add(t);
for (const m of fragText.matchAll(/\{#snippet\s+(\w+)\(([^)]*)\)\}/g)) { fragLocals.add(m[1]); for (const t of m[2].match(/[A-Za-z_$][\w$]*/g) || []) fragLocals.add(t); }
for (const m of fragText.matchAll(/\{(?:@const|:then|:catch)\s+([A-Za-z_$][\w$]*)/g)) fragLocals.add(m[1]);
if (/\{@render\s+(\w+)/.test(fragText)) for (const m of fragText.matchAll(/\{@render\s+(\w+)/g)) if (!fragLocals.has(m[1])) throw new Error(`fragment renders parent snippet ${m[1]}`);

// imports
const imports = []; // { text, names: [local] }
const importRe = /^\s*import\s+([\s\S]*?)\s+from\s+(['"][^'"]+['"]);?\s*$/;
for (let i = 0; i < scriptLines.length; i++) {
  const m = scriptLines[i].match(importRe);
  if (!m) continue;
  const names = [];
  for (const part of m[1].replace(/^type\s+/, '').split(/[{},]/)) {
    const t = part.trim().replace(/^type\s+/, '');
    if (!t) continue;
    const local = t.split(/\s+as\s+/).pop().trim();
    if (local) names.push(local);
  }
  imports.push({ line: i, text: scriptLines[i].trim(), names, spec: m[2], clause: m[1] });
}
const importNames = new Set(imports.flatMap((x) => x.names));

// top-level script declarations (4-space indent), with their full text ranges
const decls = new Map(); // name -> { start, end, text, kind }
for (let i = 0; i < scriptLines.length; i++) {
  const m = scriptLines[i].match(/^    (?:export\s+)?(let|const|function|async function)\s+([A-Za-z_$][\w$]*)/);
  if (!m) continue;
  // the declaration ends at the next top-level statement or blank-separated next decl
  let j = i;
  let depth = 0;
  for (; j < scriptLines.length; j++) {
    const l = scriptLines[j];
    for (const c of l.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, '')) { if ('{[('.includes(c)) depth++; if ('}])'.includes(c)) depth--; }
    if (depth <= 0 && (/[;}\])]\s*$/.test(l) || /^    (let|const)\s+\w+\s*=\s*[^;{[(]*$/.test(l))) break;
  }
  decls.set(m[2], { start: i, end: j, kind: m[1] });
}
// parent props
const propsM = script.match(/(?:const|let)\s+\{([^}]*)\}\s*:\s*\{([^}]*)\}\s*=\s*\$props\(\)/);
const parentProps = new Map();
if (propsM) {
  const types = new Map();
  const optional = new Set();
  for (const p of propsM[2].split(/[,;]/)) { const [k, ...t] = p.split(':'); if (k && t.length) { const kk = k.trim(); if (kk.endsWith('?')) optional.add(kk.slice(0, -1)); types.set(kk.replace('?', ''), t.join(':').trim()); } }
  // an optional parent prop without a default may be undefined -> optional in the child too
  for (const p of propsM[1].split(',')) { const [k, dflt] = p.split('=').map((x) => x.trim()); if (k) parentProps.set(k, { type: types.get(k) || 'any', optional: optional.has(k) && dflt === undefined }); }
}

const needed = [...usedByFrag].filter((n) => !fragLocals.has(n));
const fromImports = needed.filter((n) => importNames.has(n));
const fromScript = needed.filter((n) => decls.has(n) || parentProps.has(n));
const bound = new Set([...fragText.matchAll(/bind:[\w|]+=\{([A-Za-z_$][\w$]*)\}/g)].map((m) => m[1]));
// a bare name assigned in the fragment (`x = …`, `x++`, `x += …`) must stay the parent's variable -> bindable
for (const m of codeSpans(fragText).map((e) => e.replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''")).join('\n').matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:[-+*/%&|^]|\?\?|\|\||&&)?=(?![=>])|(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:\+\+|--)/g)) {
  const n = m[1] || m[2];
  if (!fragLocals.has(n)) bound.add(n);
}

const moveDecl = [];
const props = [];
const warnings = [];
for (const n of fromScript) {
  if (parentProps.has(n)) { props.push({ n, ...parentProps.get(n) }); continue; }
  const d = decls.get(n);
  const declText = scriptLines.slice(d.start, d.end + 1).join('\n');
  const otherScript = [...scriptLines.slice(0, d.start), ...scriptLines.slice(d.end + 1)].join('\n');
  const usedElsewhere = usedByRestMarkup.has(n) || new RegExp(`\\b${n.replace('$', '\\$')}\\b`).test(strip(otherScript));
  const declDeps = (strip(declText.replace(/^\s*(?:let|const|function|async function)\s+[\w$]+/, '')).match(/[A-Za-z_$][\w$]*/g) || []).filter((t) => decls.has(t) || parentProps.has(t));
  if (!usedElsewhere && !bound.has(n) && declDeps.length === 0) { moveDecl.push(n); continue; }
  const ann = declText.match(new RegExp(`(?:let|const)\\s+${n.replace('$', '\\$')}\\s*:\\s*([^=]+?)\\s*=`));
  const stateAnn = declText.match(/\$state<([^>]+)>/);
  const prim = declText.match(/=\s*\$state\(\s*(true|false|-?\d[\d.]*|'[^']*'|"[^"]*")\s*\)/);
  const primType = prim ? (/^(true|false)$/.test(prim[1]) ? 'boolean' : /^['"]/.test(prim[1]) ? 'string' : 'number') : null;
  let type = ann ? ann[1] : stateAnn ? stateAnn[1] : primType;
  if (!type && d.kind.includes('function')) {
    const sig = declText.match(/function\s+[\w$]+\s*(\([^)]*\))/);
    type = sig ? `${sig[1]} => ${/async function/.test(declText) ? 'Promise<void>' : 'void'}` : null;
  }
  if (!type) { type = 'any'; warnings.push(`prop ${n}: no type found, typed as any – tighten by hand`); }
  props.push({ n, type, bindable: bound.has(n) });
}

// rebuild an import keeping only the locals in `keep`
function trimImport(imp, keep) {
  const typeAll = /^type\s/.test(imp.clause);
  const clause = imp.clause.replace(/^type\s+/, '');
  const braceM = clause.match(/\{([^}]*)\}/);
  const before = clause.replace(/\{[^}]*\}/, '').replace(/,\s*$/, '').trim(); // default or `* as ns`
  const parts = [];
  if (before) { const local = before.split(/\s+as\s+/).pop().trim(); if (keep.has(local)) parts.push(before); }
  if (braceM) {
    const named = braceM[1].split(',').map((x) => x.trim()).filter(Boolean).filter((x) => keep.has(x.replace(/^type\s+/, '').split(/\s+as\s+/).pop().trim()));
    if (named.length) parts.push(`{ ${named.join(', ')} }`);
  }
  return `import ${typeAll ? 'type ' : ''}${parts.join(', ')} from ${imp.spec};`;
}

// child file
const childImports = [];
for (const imp of imports) {
  const used = imp.names.filter((x) => fromImports.includes(x) || moveDecl.some((d) => new RegExp(`\\b${x}\\b`).test(scriptLines.slice(decls.get(d).start, decls.get(d).end + 1).join('\n'))));
  const typeUsed = imp.names.filter((x) => props.some((p) => new RegExp(`\\b${x}\\b`).test(p.type)));
  if (!(used.length || typeUsed.length)) continue;
  childImports.push(trimImport(imp, new Set([...used, ...typeUsed])));
}
const minIndent = Math.min(...frag.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
const childMarkup = frag.map((l) => l.slice(Math.min(minIndent, l.match(/^\s*/)[0].length))).join('\n');
const propsLine = props.length
  ? `    let { ${props.map((p) => (p.bindable ? `${p.n} = $bindable()` : p.n)).join(', ')} }: { ${props.map((p) => `${p.n}${p.optional ? '?' : ''}: ${p.type}`).join('; ')} } = $props();`
  : '';
const child = [
  childMarkup,
  '',
  '<script lang="ts">',
  ...childImports.map((t) => '    ' + t),
  '',
  `    // Extracted verbatim from ${path.basename(file)} by tools/refactor/extract-component.mjs.`,
  propsLine,
  ...moveDecl.flatMap((n) => ['', ...scriptLines.slice(decls.get(n).start, decls.get(n).end + 1)]),
  '</script>',
  '',
].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');

// parent: replace fragment, drop moved decls and now-unused imports, import the child
const indent = ' '.repeat(minIndent);
const call = `${indent}<${childName} ${props.map((p) => (p.bindable ? `bind:${p.n}` : `{${p.n}}`)).join(' ')} />`;
const newLines = [...lines.slice(0, from - 1), call, ...lines.slice(to)];
let newText = newLines.join('\n');
const nsStart = newLines.findIndex((l) => /^<script lang="ts">/.test(l));
let nsLines = newText.split('\n');
const drop = new Set();
for (const n of moveDecl) { const d = decls.get(n); for (let k = d.start; k <= d.end; k++) drop.add(nsStart + 1 + k); if (nsLines[nsStart + 1 + d.end + 1] === '') drop.add(nsStart + 1 + d.end + 1); }
nsLines = nsLines.filter((_, i) => !drop.has(i));
newText = nsLines.join('\n');
// unused imports in parent
const pMarkup = newText.split(/^<script lang="ts">/m)[0] + (newText.split(/^<\/script>/m)[1] || '');
const pScript = newText.slice(newText.indexOf('<script lang="ts">'), newText.indexOf('</script>'));
const parentUses = new Set([...codeIds(pMarkup), ...(strip(pScript.replace(/^\s*import[^\n]*$/gm, '')).match(/[A-Za-z_$][\w$]*/g) || [])]);
const out2 = newText.split('\n').map((l) => {
  const m = l.match(importRe);
  if (!m) return l;
  const imp = imports.find((x) => x.text === l.trim());
  if (!imp || imp.names.some((x) => parentUses.has(x)) || /\.css['"]/.test(imp.spec)) return l;
  return null;
}).filter((l) => l !== null);
const relChild = './' + path.relative(path.dirname(file), out).split(path.sep).join('/');
const scriptIdx = out2.findIndex((l) => /^<script lang="ts">/.test(l));
out2.splice(scriptIdx + 1, 0, `    import ${childName} from '${relChild}';`);

console.log(`fragment ${from}-${to} (${to - from + 1} lines) -> ${path.relative(process.cwd(), out)}`);
console.log(`  props: ${props.map((p) => (p.bindable ? p.n + ' (bindable)' : p.n)).join(', ') || '-'}`);
console.log(`  moved declarations: ${moveDecl.join(', ') || '-'}`);
console.log(`  child imports: ${childImports.length}`);
for (const w of warnings) console.log('  warning: ' + w);
if (dry) { console.log('--- child script ---\n' + child.slice(child.indexOf('<script'))); process.exit(0); }
if (fs.existsSync(out)) throw new Error(`refusing to overwrite ${out}`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, child);
fs.writeFileSync(file, out2.join('\n'));
