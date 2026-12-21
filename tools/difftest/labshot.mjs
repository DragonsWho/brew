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
const EMPTY = new Set(['start-card']);
const SCENES = {
  'req-sentence': openReqPanel,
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

function flagIds() {
  const src = fs.readFileSync(path.join(ROOT, 'ICCPlus/src/lib/creator/lab/notes.ts'), 'utf8');
  return [...src.matchAll(/\bid:\s*'([\w-]+)'/g)].map((m) => m[1]);
}

async function shot(browser, buildDir, game, flag, on, file) {
  const bytes = fs.readFileSync(game.path);
  const { ctx, page } = await openPage(browser, buildDir, bytes, 1, P.seedRandom);
  await page.addInitScript(([f, v]) => localStorage.setItem('cafeicc-lab', JSON.stringify({ [f]: v })), [flag, on]);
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
const { games } = loadCorpus({ ...o, tier: 'all', only: o.only || 'bicyoa.neocities.org__Kabadi__optimized' });
if (!games.length) throw new Error('no game');
const out = path.resolve(o.out || path.join(WORK, 'labshots'));
fs.mkdirSync(out, { recursive: true });
const flags = o.flag ? [].concat(o.flag) : flagIds();
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
for (const f of flags) {
  for (const on of [false, true]) {
    const file = path.join(out, `${f}.${on ? 'on' : 'off'}.png`);
    try { await shot(browser, buildDir, games[0], f, on, file); console.log(file); } catch (e) { console.log(`${f} ${on}: ${String(e).slice(0, 150)}`); }
  }
}
await browser.close();
