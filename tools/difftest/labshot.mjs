#!/usr/bin/env node
// Screenshots of every UI lab flag, off and on, on one real game: for review of lab proposals.
//
//   node labshot.mjs --build <editor build|dir> [--only <game id substr>] [--flag <id>] [--out <dir>]
//
// Flags are read from ICCPlus/src/lib/creator/lab/notes.ts; the page is opened with ?lab and the
// flag set in localStorage ('cafeicc-lab'). Each flag has a scene (what to open) in SCENES below;
// a flag without a scene gets the main creator view. Output: <out>/<flag>.off.png / .on.png.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, resolveBuild, loadCorpus, openPage } from './lib.mjs';

const tb = (icon) => `.mdc-drawer .mdc-deprecated-list-item:has(.${icon}), .mdc-top-app-bar button:has(.${icon})`;
const click = (page, sel, n = 0, scope, text) => page.evaluate(C.clickNth, [sel, n, scope, text]);

// Scenes: what to open before the screenshot. Default: the creator main view.
const openRowEdit = async (page) => {
  // first row that has choices
  const r = await page.evaluate(() => [...document.querySelectorAll('.toolbar--row')].findIndex((t) => t.closest('.p-2')?.parentElement?.querySelector('.choice')));
  if (r >= 0) await page.evaluate((i) => document.querySelectorAll('.toolbar--row')[i].querySelector('button.mdi-wrench')?.click(), r);
  await page.waitForTimeout(800);
};
const openReqPanel = async (page) => {
  // open rows in the editor one by one until one has a choice with a Requirements panel
  const n = await page.evaluate(() => document.querySelectorAll('.toolbar--row').length);
  for (let i = 0; i < Math.min(n, 40); i++) {
    await page.evaluate((k) => document.querySelectorAll('.toolbar--row')[k]?.querySelector('button.mdi-wrench, button.mdi-arrow-left')?.click(), i);
    await page.waitForTimeout(500);
    if (await page.evaluate(C.clickHeader, ['^Requirements:'])) {
      await page.waitForTimeout(600);
      await page.evaluate(() => document.querySelector('[data-uitest-root]')?.scrollIntoView({ block: 'start' }));
      return;
    }
    await page.evaluate((k) => document.querySelectorAll('.toolbar--row')[k]?.querySelector('button.mdi-arrow-left')?.click(), i);
    await page.waitForTimeout(300);
  }
};
// Flags shown on a new, empty project (no game loaded).
const EMPTY = new Set(['start-card', 'all-new']);
const SCENES = {
  'req-sentence': openReqPanel,
  'settings-scope': async (page) => { await click(page, tb('mdi-cog')); await page.waitForTimeout(800); },
  'templates-preview': async (page) => { await click(page, tb('mdi-tools')); await page.waitForTimeout(500); await click(page, '.mdc-dialog--open button', 0, null, 'Template'); await page.waitForTimeout(500); },
  'design-hints': async (page) => { await click(page, tb('mdi-pencil')); await page.waitForTimeout(500); await click(page, '.mdc-dialog--open button', 0, null, 'Manage Choice Design'); },
  'saveload-sections': async (page) => { await click(page, tb('mdi-content-save')); },
  'features-grouped': async (page) => { await click(page, tb('mdi-tools')); },
  'design-grouped': async (page) => { await click(page, tb('mdi-pencil')); },
  'row-toolbar-labels': openRowEdit,
  'choice-toolbar-labels': async (page) => {
    await openRowEdit(page);
    await page.evaluate(() => { const e = document.querySelector('.lab-icon-cap'); e?.scrollIntoView({ block: 'center' }); });
  },
  'functions-common-first': async (page) => {
    await openRowEdit(page);
    await page.evaluate(C.clickHeader, ['^Functions:']);
    await page.waitForTimeout(400);
    await page.evaluate(C.clickHeader, ['^-? ?This Choice']);
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector('.lab-fn-bar')?.scrollIntoView({ block: 'start' }));
  },
  'functions-filter': async (page) => {
    await openRowEdit(page);
    await page.evaluate(C.clickHeader, ['^Functions:']);
    await page.waitForTimeout(400);
    const f = page.locator('.lab-fn-filter').first();
    if (await f.count()) { await f.fill('deselect'); await page.waitForTimeout(800); }
    await page.evaluate(() => document.querySelector('.lab-fn-filter')?.scrollIntoView({ block: 'start' }));
  },
};

// Flags whose scene needs a game with something specific (substring of a corpus id).
const GAME = { 'req-sentence': 'accuratevariety.github.io__Project-__optimized' };

function readNotes() {
  const src = fs.readFileSync(path.join(ROOT, 'ICCPlus/src/lib/creator/lab/notes.ts'), 'utf8');
  const field = (block, k) => (block.match(new RegExp(`\\b${k}:\\s*'((?:[^'\\\\]|\\\\.)*)'`)) || [])[1]?.replace(/\\'/g, "'") ?? '';
  return src.split(/\n\s*\{\s*\n/).slice(1).map((b) => ({ id: field(b, 'id'), group: field(b, 'group'), title: field(b, 'title'), what: field(b, 'what'), why: field(b, 'why') })).filter((n) => n.id);
}
const flagIds = () => readNotes().map((n) => n.id);

// index.html next to the screenshots: every flag with its note, off | on. Local only (game images).
function writeGallery(out) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const items = readNotes().filter((n) => fs.existsSync(path.join(out, `${n.id}.on.png`))).map((n) => `
<section><h2>${esc(n.title)} <code>${esc(n.id)}</code> <small>${esc(n.group)}</small></h2>
<p><b>What:</b> ${esc(n.what)}</p><p><b>Why:</b> ${esc(n.why)}</p>
<div class="pair"><figure><figcaption>off (today)</figcaption><img src="${n.id}.off.png" loading="lazy"></figure>
<figure><figcaption>on</figcaption><img src="${n.id}.on.png" loading="lazy"></figure></div></section>`).join('\n');
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>cafeicc UI lab</title>
<style>body{font:15px/1.45 system-ui,sans-serif;margin:24px;max-width:1700px}section{margin:0 0 40px}h2{margin:0 0 6px}
small{opacity:.6;font-weight:400}.pair{display:flex;gap:12px}figure{margin:0;flex:1}img{width:100%;border:1px solid #ccc}
figcaption{font-weight:600;margin:4px 0}</style>
<h1>cafeicc UI lab – every flag, off and on</h1><p>Generated by tools/difftest/labshot.mjs. Open the editor with <code>?lab</code> to try them.</p>
${items}`);
  console.log(path.join(out, 'index.html'));
}

async function shot(browser, buildDir, game, flag, on, file) {
  const bytes = fs.readFileSync(game.path);
  const { ctx, page } = await openPage(browser, buildDir, bytes, 1, P.seedRandom);
  const set = flag === 'all-new' ? Object.fromEntries(flagIds().map((id) => [id, on])) : { [flag]: on };
  await page.addInitScript((v) => localStorage.setItem('cafeicc-lab', JSON.stringify(v)), set);
  await page.goto(BASE + 'index.html?lab', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('button', { name: /open cyoa creator/i }).click({ timeout: 30000 });
  await page.waitForSelector('.mdc-drawer, .mdc-top-app-bar', { timeout: 15000 });
  if (!EMPTY.has(flag)) {
  await click(page, tb('mdi-content-save'));
  await page.locator('.mdc-dialog--open input[type=file][accept*=".json"]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: bytes });
  await page.waitForFunction(() => document.querySelectorAll('.toolbar--row').length > 0, null, { timeout: 45000, polling: 200 });
  }
  for (let i = 0; i < 4 && (await page.evaluate(C.openDialogs)); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await page.waitForTimeout(500);
  if (SCENES[flag]) await SCENES[flag](page);
  await page.mouse.move(1279, 899);
  await page.waitForTimeout(800);
  await page.screenshot({ path: file });
  await ctx.close();
}

const o = args(process.argv.slice(2));
const buildDir = resolveBuild(o.build || '../../ICCPlus/dist', 'editor');
const { games: all } = loadCorpus({ ...o, tier: 'all', only: undefined });
const pick = (id) => all.find((g) => (g.id || '').includes(id));
const defaultGame = pick(o.only || 'bicyoa.neocities.org__Kabadi__optimized');
if (!defaultGame) throw new Error('no game');
const out = path.resolve(o.out || path.join(WORK, 'labshots'));
fs.mkdirSync(out, { recursive: true });
const flags = o.flag ? [].concat(o.flag) : flagIds();
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
for (const f of flags) {
  for (const on of [false, true]) {
    const file = path.join(out, `${f}.${on ? 'on' : 'off'}.png`);
    try { await shot(browser, buildDir, (!o.only && GAME[f] && pick(GAME[f])) || defaultGame, f, on, file); console.log(file); } catch (e) { console.log(`${f} ${on}: ${String(e).slice(0, 150)}`); }
  }
}
await browser.close();
writeGallery(out);
