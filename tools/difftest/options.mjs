#!/usr/bin/env node
// What every checkbox and switch of the editor does to the project: one small project, every part of the walk
// (creator-walk.mjs); each option is switched on and off again, options that appear only then included. Recorded: the
// change of the project and the controls that are shown. Reference vs candidate.
//
//   node options.mjs run --ref <build> --cand <build|dir> [--only <part of a step name>] [--jobs 6] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { control, openInEditor, tb, walk } from './creator-walk.mjs';
import { WORK, BASE, CHROME, CHROME_ARGS, args, resolveBuild, openPage, firstValueDiff } from './lib.mjs';

const req = (type, more) => ({ required: true, type, reqId: '', requireds: [], orRequired: [], orRequireds: [], ...more });
const score = (idx) => ({ id: 'gold', idx, value: '5', beforeText: 'Cost:', afterText: 'gold', type: '', requireds: [], showScore: true });
const addon = (id, more = {}) => ({ id, title: id, text: 'text', template: 1, image: '', requireds: [], isSelectable: true, scores: [score(`s-${id}`)], groups: [], isActive: false, multipleUseVariable: 0, ...more });
const choice = (id, more = {}) => ({ id, title: id, text: 'text', template: 1, image: '', objectWidth: '', scores: [score(`s-${id}`)], addons: [], groups: [], requireds: [], isActive: false, multipleUseVariable: 0, ...more });
const row = (id, objects) => ({ id, title: id, titleText: 'text', template: 1, image: '', objectWidth: 'col-md-3', allowedChoices: 0, currentChoices: 0, requireds: [], objects });
const PROJECT = {
  version: '2.11.4',
  rows: [
    { ...row('one', [choice('a', { isPrivateStyling: true, styling: {}, groups: ['g'], objectDesignGroups: ['d'], requireds: [req('id', { reqId: 'b' }), req('points', { reqId: 'gold', operator: '1', reqPoints: 3 })], addons: [addon('x')] })]), isPrivateStyling: true, styling: {} },
    row('two', [choice('b'), choice('c')]),
  ],
  backpack: [], groups: [{ id: 'g', name: 'g', elements: ['a'] }], objectDesignGroups: [{ id: 'd', name: 'd', elements: ['a'] }],
  pointTypes: [{ id: 'gold', name: 'gold', startingSum: 100, initValue: 100, activatedId: '', beforeText: 'Gold:', afterText: '' }],
  words: [{ id: 'w', replaceText: 'word' }], variables: [{ id: 'v', isTrue: false }],
};

// Runs in the page before the editor: keeps the reactive project object, so its state can be read at any moment.
function keepProject() {
  const Real = window.Proxy;
  window.Proxy = new Real(Real, { construct(target, a) {
    const p = Reflect.construct(target, a);
    if (a[0] && typeof a[0] === 'object' && 'backpack' in a[0] && 'pointTypes' in a[0] && 'rows' in a[0]) (window.__projects ??= []).push(p);
    return p;
  } });
}
const readProject = () => JSON.parse(JSON.stringify(window.__projects.find((p) => p.rows?.some((r) => r.id === 'one')) ?? null));

// Every visible checkbox and switch of the open part, named by its label; the n-th of equal names gets #n.
function options([rootSel, mark]) {
  const visible = (el) => el.getClientRects().length > 0;
  const open = [...document.querySelectorAll('.mdc-dialog--open')];
  const root = rootSel ? document.querySelector(rootSel) : open[open.length - 1];
  const seen = {}, out = [];
  for (const el of root?.querySelectorAll('.mdc-checkbox input, button[role=switch]') ?? []) {
    if (!visible(el.closest('.mdc-checkbox') || el) || el.closest('.smui-accordion__panel:not(.smui-accordion__panel--open)')) continue;
    const label = (el.closest('.mdc-form-field')?.querySelector('label')?.innerText || el.closest('[class*=col]')?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    seen[label] = (seen[label] || 0) + 1;
    const name = `${label}#${seen[label]}`;
    const on = el.matches('input') ? el.checked : el.getAttribute('aria-checked') === 'true';
    if (name === mark) (el.closest('.mdc-checkbox') || el).setAttribute('data-uitest-option', '');
    else (el.closest('.mdc-checkbox') || el).removeAttribute('data-uitest-option');
    out.push({ name, on, off: el.disabled || !!el.closest('.disabled') });
  }
  return out;
}

function flat(v, p = '', out = {}) {
  if (v && typeof v === 'object' && Object.keys(v).length) for (const k of Object.keys(v)) flat(v[k], `${p}/${k}`, out);
  else out[p] = JSON.stringify(v);
  return out;
}
function change(a, b) {
  const x = flat(a), y = flat(b), out = {};
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (x[k] !== y[k]) out[k] = `${x[k] ?? '-'} -> ${y[k] ?? '-'}`;
  return out;
}

async function tryOptions(browser, buildDir, name) {
  const { ctx, page, errors } = await openPage(browser, buildDir, Buffer.from(JSON.stringify(PROJECT)), 1, P.seedRandom);
  const trace = [];
  try {
    await page.addInitScript(keepProject);
    await openInEditor(page, BASE + 'index.html?classic', Buffer.from(JSON.stringify(PROJECT)), 45000);
    const c = control(page);
    c.project = PROJECT;
    const steps = Object.fromEntries(PARTS);
    let root;
    const need = [/^(Choice|Addon) >/.test(name) && 'Row edit', /^Choice > Functions >/.test(name) && 'Choice > Functions', /^Addon > Functions > (?!This)/.test(name) && 'Addon > Functions > This Addon', name].filter(Boolean);
    for (const s of need) { root = await steps[s](c); await c.settled(); }
    if (root === undefined) return { absent: true, trace, errors };
    const look = () => page.evaluate(options, [root]);
    const flip = async (path, option) => {
      const before = await page.evaluate(readProject);
      const state = (list) => list.find((x) => x.name === option)?.on;
      const was = state(await look());
      // A real click: with el.click() the change handlers run before the new value is written. Again if a panel that was
      // still moving made it miss.
      for (let i = 0; i < 3 && state(await page.evaluate(options, [root, option])) === was; i++) {
        await page.locator('[data-uitest-option]').click({ force: true, timeout: 5000 });
        await c.settled();
      }
      const shown = await page.evaluate(C.uiSnap, root);
      trace.push({ path, project: change(before, await page.evaluate(readProject)), controls: shown.controls, dialogs: shown.dialogs });
    };
    const walkOptions = async (list, where) => {
      // From the bottom up: an option above ("this addon is selectable") can close the panel that holds the others.
      for (const { name: option } of [...list].reverse()) {
        const was = await look();
        const cur = was.find((x) => x.name === option);
        if (!cur || cur.off) continue;
        // Closes the panel under test; tried in the part "Choice > Addons".
        if (/^Addon >/.test(name) && /^This addon is selectable/.test(option)) continue;
        const at = [...where, option];
        await flip(`${at.join(' > ')} [${cur.on ? 'off' : 'on'}]`, option);
        const now = await look();
        if (at.length < 4) await walkOptions(now.filter((x) => !x.off && !was.some((y) => y.name === x.name && !y.off)), at);
        if ((await look()).some((x) => x.name === option && !x.off)) await flip(`${at.join(' > ')} [${cur.on ? 'on' : 'off'}]`, option);
      }
    };
    await walkOptions(await look(), []);
  } finally {
    await ctx.close();
  }
  return { trace, errors };
}

// Parts behind the lists, which the plain walk does not reach.
const inList = (n, icon) => async (c) => {
  await Object.fromEntries(walk())[`Features > #${n}`](c);
  await c.settled();
  await c.click('.category-slot', 0, 'dialog', '^show all');
  await c.settled();
  return !icon || (await c.click(`.point-slot .${icon}`, 0, 'dialog')) ? null : undefined;
};
// The design dialogs of one row and one choice ("own look").
const ownLook = (settings, i) => async (c) => {
  const steps = Object.fromEntries(walk());
  await steps['Row edit'](c);
  await c.settled();
  await steps[settings](c);
  await c.settled();
  return (await c.click('button:has(.line-default)', i, 'dialog')) ? null : undefined;
};
const PARTS = [
  ...walk(), ['Points > List', inList(0)], ['Points > Settings', inList(0, 'mdi-cog')],
  ...Array.from({ length: 10 }, (_, i) => [`Own look of a row #${i}`, ownLook('Row edit > Row Settings', i)]),
  ...Array.from({ length: 8 }, (_, i) => [`Own look of a choice #${i}`, ownLook('Choice > Settings', i)]),
];

const o = args(process.argv.slice(2));
if (o._[0] !== 'run') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).join('\n')); process.exit(2); }
const sides = [resolveBuild(o.ref, 'editor'), resolveBuild(o.cand, 'editor')];
const names = PARTS.map(([n]) => n).filter((n) => !o.only || n.includes(o.only));
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
const queue = [...names], report = {};
let bad = 0, done = 0;
await Promise.all(Array.from({ length: Number(o.jobs || 6) }, async () => {
  for (let n; (n = queue.shift());) {
    const [a, b] = await Promise.all(sides.map((s) => tryOptions(browser, s, n).catch((e) => ({ crash: String(e).slice(0, 300) }))));
    const i = a.trace?.findIndex((t, k) => firstValueDiff(t, b.trace?.[k])) ?? 0;
    const diff = a.crash || b.crash ? { crash: [a.crash, b.crash] } : firstValueDiff(a, b) && { at: a.trace[i]?.path, ref: a.trace[i]?.project, cand: b.trace[i]?.project, first: firstValueDiff(a.trace[i] ?? a, b.trace[i] ?? b) };
    report[n] = { ref: a, cand: b, diff };
    if (diff) bad++;
    done += a.trace?.length || 0;
    if (diff) console.log(`[${names.length - queue.length}/${names.length}] X ${n}: ${JSON.stringify(diff).slice(0, 900)}`);
    if (o.list) for (const t of a.trace ?? []) console.log(`  ${n} | ${t.path} | ${JSON.stringify(t.project).slice(0, 200)}`);
  }
}));
await browser.close();
const file = path.join(WORK, 'runs', `options-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
fs.writeFileSync(file, JSON.stringify(report));
console.log(`\nsame ${names.length - bad}, DIFF ${bad}; ${done} switches\nreport: ${file}`);
process.exit(bad ? 1 : 0);
