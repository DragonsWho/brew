#!/usr/bin/env node
// <FormField><Checkbox|Switch bind:checked onchange={set or delete fields}/>{#snippet label()}…</FormField>  →  <Toggle …>
// Rewrites only what it understands completely; the rest is printed. node tools/refactor/toggles.mjs [--write] <files>
import fs from 'node:fs';
import { parse } from 'svelte/compiler';
import ts from 'typescript';

const write = process.argv.includes('--write');
let total = 0;
for (const file of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
  const src = fs.readFileSync(file, 'utf8');
  const cut = (n) => src.slice(n.start, n.end);
  const edits = [];
  const skip = (n, why) => console.log(`  ${file}:${src.slice(0, n.start).split('\n').length} skipped: ${why}`);
  const visit = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(visit);
    if (n.type === 'Component' && n.name === 'FormField') {
      const e = convert(n);
      if (typeof e === 'string') edits.push([n.start, n.end, e]); else if (e) skip(n, e.why);
    }
    for (const k of Object.keys(n)) if (k !== 'metadata') visit(n[k]);
  };

  function convert(n) {
    const kids = n.fragment.nodes.filter((c) => !(c.type === 'Text' && !c.data.trim()) && c.type !== 'Comment');
    const box = kids.find((c) => c.type === 'Component' && /^(Checkbox|Switch)$/.test(c.name));
    if (!box) return null;
    const label = kids.find((c) => c.type === 'SnippetBlock' && c.expression.name === 'label');
    if (!label || kids.length !== 2) return { why: 'other children' };
    let cls = '', disabled = '';
    for (const a of n.attributes) {
      if (a.name !== 'class') return { why: `FormField ${a.name}` };
      const v = cut(a).slice('class='.length);
      const m = v.match(/^"\{(.+?) \? 'disabled ' : ''\}(.*)"$/);
      if (m) { disabled = m[1]; cls = `"${m[2]}"`; } else cls = v;
    }
    let bind, handler;
    for (const a of box.attributes) {
      if (a.type === 'BindDirective' && a.name === 'checked') bind = a.expression;
      else if (a.name === 'onchange' || a.name === 'onSMUISwitchChange') handler = a.value.expression;
      else if (box.name === 'Switch' && (cut(a) === 'color="secondary"' || cut(a) === 'class="switch-scale"')) continue;
      else if (a.name === 'disabled') disabled = disabled ? `${disabled} || ${cut(a.value.expression)}` : cut(a.value.expression);
      else return { why: `${box.name} ${cut(a).slice(0, 40)}` };
    }
    if (box.name === 'Switch' && !cut(box).includes('switch-scale')) return { why: 'plain switch' };
    if (box.attributes.some((a) => a.name === 'disabled')) return { why: 'disabled control' };
    let ref;
    if (bind?.type === 'SequenceExpression') {
      const m = cut({ start: bind.start, end: bind.end }).match(/^\(\) => ([\w.!?[\]]+)\.(\w+) \?\? false,\s*\(e\) => (.*)$/s);
      if (!m || !new RegExp(`^\\{?\\s*${`${m[1]}.${m[2]}`.replace(/[.[\]!?]/g, '\\$&')} = e;?\\s*\\}?$`).test(m[3])) return { why: `bind ${cut(bind).slice(0, 80)}` };
      ref = [m[1], m[2]];
    } else if (bind?.type === 'MemberExpression') ref = [cut(bind.object), bind.property.name];
    else return { why: 'local state' };
    const [obj, key] = ref, full = `${obj}.${key}`;

    let on = [], clear = null, more = null;
    if (handler) {
      const code = cut(handler);
      const sf = ts.createSourceFile('x.ts', `(${code})`, ts.ScriptTarget.Latest, true);
      const text = (x) => x.getText(sf);
      const fn = sf.statements[0].expression.expression;
      if (!ts.isArrowFunction(fn) || !ts.isBlock(fn.body)) more = [code, 'whole'];
      else {
        const [s, ...others] = fn.body.statements;
        const list = (x) => (!x ? [] : ts.isBlock(x) ? [...x.statements] : [x]);
        let yes, no;
        if (s && !others.length && ts.isIfStatement(s)) {
          const c = text(s.expression);
          if (c === full) [yes, no] = [list(s.thenStatement), list(s.elseStatement)];
          else if (c === `!${full}`) [yes, no] = [list(s.elseStatement), list(s.thenStatement)];
        }
        if (!yes) more = [`() => ${text(fn.body)}`, 'whole'];
        else {
          const restOn = [], restOff = [];
          for (const x of yes) {
            const e = ts.isExpressionStatement(x) && x.expression;
            if (e && ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(e.left) && text(e.left.expression) === obj && !text(e.right).includes(`${obj}.`)) on.push(`${e.left.name.text}: ${text(e.right)}`);
            else restOn.push(text(x));
          }
          const gone = [];
          for (const x of no) {
            const e = ts.isExpressionStatement(x) && ts.isDeleteExpression(x.expression) && x.expression.expression;
            if (e && ts.isPropertyAccessExpression(e) && text(e.expression) === obj) gone.push(e.name.text); else restOff.push(text(x));
          }
          if (gone.includes(key)) clear = [...new Set(gone.filter((k) => k !== key))];
          else restOff.unshift(...gone.map((k) => `delete ${obj}.${k};`));
          if (restOn.length || restOff.length) {
            const part = (l) => (l.length === 1 && !l[0].includes('\n') && !/^(if|for)/.test(l[0]) ? l[0] : `{\n${l.join('\n')}\n}`);
            const braced = (l) => (part(l).startsWith('{') ? part(l) : `{\n${part(l)}\n}`);
            const body = restOn.length && restOff.length ? `if (on) ${braced(restOn)} else ${braced(restOff)}` : restOn.length ? `if (on) ${part(restOn)}` : `if (!on) ${part(restOff)}`;
            more = [`(on) => {\n${body}\n}`, 'part'];
          }
        }
      }
    }
    const pad = src.slice(src.lastIndexOf('\n', n.start) + 1, n.start).match(/^\s*/)[0];
    const attrs = [`of={${obj}}`, `key="${key}"`];
    if (box.name === 'Switch') attrs.push('switch');
    if (cls && cls !== '""') attrs.push(`class=${cls}`);
    if (disabled) attrs.push(`disabled={!!${/^[\w.!]+$/.test(disabled) ? disabled : `(${disabled})`}}`);
    if (on.length) attrs.push(`on={() => ({ ${on.join(', ')} })}`);
    if (clear) attrs.push(clear.length ? `clear={[${clear.map((k) => `'${k}'`).join(', ')}]}` : 'clear');
    if (more) { attrs.push(`onchange={${more[0]}}`); console.log(`  ${file}:${src.slice(0, n.start).split('\n').length} ${more[1]}: ${more[0].replace(/\s+/g, ' ').slice(0, 260)}`); }
    const body = label.body.nodes;
    const inner = src.slice(body[0].start, body.at(-1).end).trim();
    total++;
    // Long attribute lists go one per line, long field lists wrap.
    const one = `<Toggle ${attrs.join(' ')}>${inner}</Toggle>`;
    if (one.length < 150 && !one.includes('\n')) return one;
    const wrap = (a) => {
      if (a.startsWith('onchange')) {
        let depth = 1;
        return a.split('\n').map((l, i) => {
          const t = l.trim(), d = (t.match(/[{([]/g) || []).length - (t.match(/[})\]]/g) || []).length;
          const at = depth - (/^[})\]]/.test(t) ? 1 : 0);
          if (i) depth += d;
          return i ? `${pad}    ${'    '.repeat(Math.max(at, 0))}${t}` : t;
        }).join('\n');
      }
      if (a.length < 130) return a;
      const [, head, items, tail] = a.match(/^(clear=\{\[|on=\{\(\) => \(\{ )(.*?)(\]\}|\s*\}\)\})$/s) || [];
      if (!items) return a;
      const lines = ['']; for (const it of items.split(/, (?=['\w]+(?:'|:|$))/)) { if ((lines.at(-1) + it).length > 110) lines.push(''); lines[lines.length - 1] += `${it}, `; }
      return `${head.trimEnd()}\n${lines.map((l) => `${pad}        ${l.trimEnd()}`).join('\n')}\n${pad}    ${tail.trim()}`;
    };
    const short = attrs.filter((a) => !/^(on|clear=|onchange)/.test(a)), long = attrs.filter((a) => /^(on|clear=|onchange)/.test(a));
    return `<Toggle ${short.join(' ')}${long.map((a) => `\n${pad}    ${wrap(a)}`).join('')}${long.length ? `\n${pad}` : ''}>${inner}</Toggle>`;
  }

  visit(parse(src, { modern: true }).fragment);
  if (!edits.length) continue;
  let out = src;
  for (const [a, b, e] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + e + out.slice(b);
  for (const [tag, re] of [['Checkbox', /^\s*import Checkbox from .*\n/m], ['Switch', /^\s*import Switch from .*\n/m], ['FormField', /^\s*import FormField from .*\n/m]]) if (!out.includes(`<${tag}`)) out = out.replace(re, '');
  if (!/import Toggle from/.test(out)) {
    const up = file.split('/creator/')[1].split('/').length - 1;
    out = out.replace(/(<script lang="ts"[^>]*>\n)/, `$1    import Toggle from '${up ? '../'.repeat(up) : './'}Toggle.svelte';\n`);
  }
  console.log(`${file}: ${edits.length} options, ${src.split('\n').length} -> ${out.split('\n').length} lines`);
  if (write) fs.writeFileSync(file, out);
}
console.log(total, 'options');
