#!/usr/bin/env node
// Everything in one small game (zoo-game.mjs), clicked through with the result written beside each click. About 15 seconds.
//
//   node tools/difftest/zoo.mjs [--viewer <dist>] [--editor <dist>] [--ref baseline-2.11.4] [--only <case>] [--fields] [--keep <file>]
//
// Played by our viewer, by our viewer after the game was opened and saved in our editor, and by the original: a case that is not marked `fixed`
// must go the same way there and look the same after each click, so what is written in the game is what ICC Plus does. --keep writes the game as a project file.
// --fields: which settings of real games (.difftest/logic) no case has, with the number of games.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import { BASE, CHROME, CHROME_ARGS, ROOT, WORK, args, openPage, resolveBuild } from './lib.mjs';
import { zooGame } from './zoo-game.mjs';
import { saveWindow } from './brew-page.mjs';

const o = args(process.argv.slice(2)), { game, plan } = zooGame();
if (o.keep) { fs.writeFileSync(o.keep, JSON.stringify(game)); process.exit(); }
if (o.fields) { fields(); process.exit(); }
const cases = plan.filter((c) => !o.only || o.only.split(',').includes(c.key)), bytes = Buffer.from(JSON.stringify(game));

/** In the page: what is taken in the case, its points, its words. */
function state(key) {
  const taken = [], words = [], own = (el, kind) => [...el.classList].map((x) => x.slice(kind.length + 1)).find((x) => x.startsWith(`${key}-`));
  for (const kind of ['choice', 'addon']) for (const el of document.querySelectorAll(`.${kind}`)) {
    const id = own(el, kind);
    if (!id) continue;
    if (kind === 'choice') words.push(el.innerText);
    if (!el.classList.contains(`${kind}-selected`)) continue;
    const uses = [...el.querySelectorAll('button.counter-icons')].find((b) => b.closest('.choice, .addon') === el)?.parentElement.parentElement.innerText.match(/-?\d+/)?.[0];
    taken.push(id.slice(key.length + 1) + (uses ? `*${uses}` : ''));
  }
  const bar = document.querySelector('.pointBar').innerText.replace(/\s+/g, ' ');
  return { taken: taken.sort().join(' '), sum: new RegExp(`(?:^| )${key}: ?(-?[\\d.]+)`).exec(bar)?.[1] ?? '-', words: words.join(' ').replace(/\s+/g, ' ') };
}
function press([key, act]) {
  if (act.startsWith('ok') || act.startsWith('[')) {
    const dialog = document.querySelector('.mdc-dialog--open'), field = dialog?.querySelector('input, textarea');
    if (field && act.includes(':')) { field.value = act.slice(3); field.dispatchEvent(new Event('input', { bubbles: true })); field.dispatchEvent(new Event('change', { bubbles: true })); }
    const buttons = [...dialog?.querySelectorAll('.mdc-dialog__actions button') ?? []];
    (buttons.find((b) => act.startsWith('[') ? b.innerText.toLowerCase() === act.slice(1, -1).toLowerCase() : /accept|yes|ok|confirm|save/i.test(b.innerText)) ?? buttons.at(-1))?.click();
    return buttons.length > 0;
  }
  const [, name, sign] = /^(.*?)([+-]?)$/.exec(act), part = name.split('.')[1];
  const el = name === '#' ? document.querySelector(`.choice-${key}-a`).closest(':has(button.row-button)').querySelector('button.row-button') : document.querySelector(part ? `.addon-${key}-${part}` : `.choice-${key}-${name}`);
  if (!el) return false;
  (sign ? el.querySelectorAll('button.counter-icons')[sign === '+' ? 1 : 0] : el).click();
  return true;
}
/** How the rows of the case look: words and styles, as text to compare. */
function look(key) {
  const sorted = (el) => [...el.style].sort().map((name) => `${name}: ${el.style.getPropertyValue(name)}`).join('; '), out = [];
  const cards = [...document.querySelectorAll('.choice')].filter((el) => [...el.classList].some((x) => x.startsWith(`choice-${key}-`)));
  for (const card of cards) for (const el of [card, ...card.querySelectorAll('[style]')]) out.push(`${el.tagName}.${[...el.classList].filter((c) => !/^(svelte|s)-/.test(c)).join('.')} { ${sorted(el)} }`);
  const bar = [...document.querySelectorAll('.pointBar, .pointBar *')].filter((el) => el.innerText?.trim().startsWith(`${key}:`)).at(-1);
  return [...out, bar ? `bar ${bar.innerText} { ${sorted(bar)} }` : '', ...cards.map((x) => x.innerText.replace(/\s+/g, ' '))];
}
const isMet = (is, { taken, sum, text, isGone }) => (taken === '?' || is.taken === taken) && (sum === undefined || is.sum === sum) && (text === undefined || is.words.includes(text) !== isGone);
const tell = (is) => `${is.taken || 'nothing'} | ${is.sum}`;

/** { 'case step': what came of it }, and what went otherwise than written. */
async function walk(browser, dir, bytes, isOurs) {
  const { ctx, page, errors } = await openPage(browser, dir, bytes, 1, P.seedRandom), out = {}, wrong = [], looks = {};
  await page.goto(BASE + 'index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(P.loaded, null, { timeout: 30000, polling: 100 });
  for (const c of cases) {
    let last;
    looks[`${c.key} 0: before`] = await page.evaluate(look, c.key);
    for (const [i, step] of c.steps.entries()) {
      const name = `${c.key} ${i + 1}: ${step.step}`, before = errors.length;
      if (last && tell(await page.evaluate(state, c.key)) !== last) wrong.push(`${name} – it changed by itself before: was ${last}`);
      const isThere = await page.evaluate(press, [c.key, step.act]);
      let is;
      // Nothing should happen: give it the time to happen.
      await page.waitForTimeout(last !== undefined && last === `${step.taken || 'nothing'} | ${step.sum ?? last.split('| ')[1]}` ? 120 : 20);
      for (let t = 0; t < (isOurs || !c.fixed ? 25 : 5); t++) {
        is = await page.evaluate(state, c.key);
        if (isMet(is, step)) break;
        await page.waitForTimeout(50);
      }
      last = tell(is);
      looks[name] = await page.evaluate(look, c.key);
      out[name] = last;
      if (!isThere) wrong.push(`${name} – no such card on the page`);
      else if (!isMet(is, step)) wrong.push(`${name} – came: ${last}${step.text ? ` "${is.words}"` : ''}`);
      if (errors.length > before) wrong.push(`${name} – ${errors.at(-1)}`);
    }
  }
  await ctx.close();
  return { out, wrong, looks };
}

/** As an author does it: Open project, Save the project file. */
async function saveInEditor(dir) {
  const { ctx, page } = await openPage(browser, dir, bytes, 1, P.seedRandom);
  await page.goto(BASE + 'index.html');
  await page.getByRole('button', { name: /Open project/ }).click();
  await page.locator('input[type=file]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: bytes });
  await page.waitForFunction((n) => window.debugApp?.rows.length === n, game.rows.length);
  const save = await saveWindow(page);
  const [file] = await Promise.all([page.waitForEvent('download'), save.getByRole('button', { name: 'Save the project file' }).click()]);
  const text = fs.readFileSync(await file.path());
  await ctx.close();
  return text;
}

/** The settings of real games that no case switches on. */
function fields() {
  const isOn = (v) => ![undefined, null, false, '', 0, '0'].includes(v) && !(typeof v === 'object' && !Object.keys(v).length);
  const read = (game) => {
    const seen = new Set(), see = (kind, x) => { if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (isOn(v)) seen.add(`${kind}.${k}`); };
    const needs = (list) => { for (const r of Array.isArray(list) ? list : []) if (r && typeof r === 'object') { seen.add(`requirement.${r.type}${['id', 'or', 'gid'].includes(r.type) ? '' : ` ${r.operator}`}${r.required ? '' : ' not'}`); needs(r.requireds); } };
    const card = (kind, x) => { see(kind, x); needs(x?.requireds); for (const s of x?.scores ?? []) { see('price', s); needs(s?.requireds); } for (const a of x?.addons ?? []) card('addon', a); };
    for (const row of game?.rows ?? []) { see('row', row); needs(row?.requireds); for (const x of row?.objects ?? []) card('card', x); }
    for (const x of game?.pointTypes ?? []) see('point', x);
    return seen;
  };
  const ours = read(game), count = new Map(), dir = path.join(WORK, 'logic');
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.gz')) for (const x of read(JSON.parse(gunzipSync(fs.readFileSync(path.join(dir, f))).toString()))) count.set(x, (count.get(x) ?? 0) + 1);
  const missing = [...count].filter(([x, n]) => n >= 5 && !ours.has(x)).sort((a, b) => b[1] - a[1]);
  console.log(missing.map(([x, n]) => `${x} ${n}`).join('\n'));
  console.log(`\n${[...count].filter(([x, n]) => n >= 5 && ours.has(x)).length} settings of real games are here, ${missing.length} are not (those of 5 games or more)`);
}

/** The original does not change: it plays once, and again only after a change of the game or of this file (.difftest/zoo/). */
async function original() {
  const ref = o.ref ?? 'baseline-2.11.4', hash = createHash('sha1').update(ref + (o.only ?? ''));
  for (const f of ['zoo.mjs', 'zoo-game.mjs']) hash.update(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), f)));
  const kept = path.join(WORK, 'zoo', `${hash.digest('hex')}.json`);
  if (fs.existsSync(kept)) return JSON.parse(fs.readFileSync(kept, 'utf8'));
  const played = await walk(browser, resolveBuild(ref, 'viewer'), bytes, false);
  fs.mkdirSync(path.dirname(kept), { recursive: true });
  fs.writeFileSync(kept, JSON.stringify(played));
  return played;
}

const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
const viewer = path.resolve(o.viewer ?? path.join(ROOT, 'ICCPlus_Viewer/dist')), editor = path.resolve(o.editor ?? path.join(ROOT, 'ICCPlus/dist'));
const t0 = Date.now(), lines = [];
const [ours, saved, theirs] = await Promise.all([
  walk(browser, viewer, bytes, true),
  fs.existsSync(path.join(editor, 'index.html')) ? saveInEditor(editor).then((again) => walk(browser, viewer, again, true)) : { wrong: [] },
  original(),
]);
await browser.close();
const isFixed = new Set(cases.filter((c) => c.fixed).map((c) => c.key)), caseOf = (name) => name.split(' ')[0];
for (const x of ours.wrong) lines.push(`viewer        ${x}`);
for (const x of saved.wrong) if (!ours.wrong.includes(x)) lines.push(`after saving  ${x}`);
for (const x of theirs.wrong) if (!isFixed.has(caseOf(x))) lines.push(`the original  ${x}`);
for (const key of isFixed) if (!theirs.wrong.some((x) => caseOf(x) === key)) lines.push(`the original  ${key}: marked as fixed by us, yet it plays the same there`);
// Ours and the original look the same after each click.
for (const [name, a] of Object.entries(ours.looks)) {
  const b = theirs.looks[name], at = a.findIndex((x, i) => x !== b[i]);
  if (!isFixed.has(caseOf(name)) && (at >= 0 || a.length !== b.length)) lines.push(`looks other   ${name} – ours: ${a[at]} – the original: ${b[at]}`);
}
if (lines.length) console.log(lines.join('\n'));
const bad = new Set(lines.map((x) => caseOf(x.slice(14)))).size;
console.log(`same ${cases.length - bad}, DIFF ${bad}; ${Object.keys(ours.out).length} clicks, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exitCode = bad ? 1 : 0;
