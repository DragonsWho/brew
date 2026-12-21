#!/usr/bin/env node
// Gate of the compatibility save (docs/compat.md, 4.4d): open a game by link in our editor, PLAY it there with random
// clicks, make one edit, save it. The file must be the original one plus that edit – nothing else.
//
//   node compat-save.mjs [--editor <editor dist>] [--tier quick|all] [--only <substr>] [--jobs 5] [--clicks 12]
//
// Three saves per game: untouched, after the clicks, and after one edit (first row's debug title) + a trip through a
// browser slot and a page reload.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, loadCorpus, openPage, prng, hashStr, runSuite, finishSuite } from './lib.mjs';

const GAME = 'https://game.test/g/';
const tb = (icon) => `.mdc-drawer .mdc-deprecated-list-item:has(.${icon}), .mdc-top-app-bar button:has(.${icon})`;
const EDIT = 'Edited by compat-save';

async function saveDialog(page) {
  if (await page.locator('.mdc-dialog--open').count()) return;
  await page.waitForSelector('.mdc-drawer, .mdc-top-app-bar', { timeout: 15000 });
  if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) throw new Error('no save/load');
  await page.locator('.mdc-dialog--open .lab-ofc').waitFor({ timeout: 15000 });
}
async function closeAll(page) {
  for (let i = 0; i < 8 && (await page.evaluate(C.openDialogs)); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
}
async function save(page) {
  await saveDialog(page);
  const dl = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: /save to disk/i }).click({ timeout: 20000 });
  const saved = JSON.parse(fs.readFileSync(await (await dl).path(), 'utf8'));
  await closeAll(page);
  if (!saved.cafeicc) throw new Error('not saved in compatibility mode');
  delete saved.cafeicc;
  return saved;
}
async function openEditor(page) {
  await page.goto(BASE + 'index.html?lab', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('button', { name: /open cyoa creator/i }).click({ timeout: 30000 });
}

// Every differing leaf (at most 40) as "path old -> new".
function leaves(a, b, p = '', out = []) {
  if (out.length >= 40 || JSON.stringify(a) === JSON.stringify(b)) return out;
  const both = a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b);
  if (both) for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) leaves(a[k], b[k], Array.isArray(a) ? `${p}[${k}]` : `${p}.${k}`, out);
  else out.push(`${p} ${String(JSON.stringify(a)).slice(0, 50)} -> ${String(JSON.stringify(b)).slice(0, 50)}`);
  return out;
}

async function check(browser, editorDir, game, clicks) {
  const bytes = fs.readFileSync(game.path);
  const orig = JSON.parse(bytes);
  const { ctx, page, errors } = await openPage(browser, editorDir, bytes, 1, P.seedRandom);
  const cors = { 'access-control-allow-origin': '*' };
  await ctx.route(GAME + '**', (r) => (r.request().url() === GAME + 'project.json'
    ? r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: bytes }) : r.fulfill({ status: 404, headers: cors, body: '' })));
  await page.addInitScript(() => localStorage.setItem('cafeicc-lab', '{"open-from-cafe":true}'));
  const diffs = [];
  const compare = (step, want, got) => diffs.push(...leaves(want, got).map((d) => `${step} ${d}`));
  try {
    await openEditor(page);
    await saveDialog(page);
    await page.locator('.lab-ofc input').fill(GAME);
    await page.locator('.lab-ofc-row button').click();
    await page.locator('.lab-ofc-info, .lab-ofc-error').first().waitFor({ timeout: 60000 });
    if (await page.locator('.lab-ofc-error').count()) throw new Error(await page.locator('.lab-ofc-error').innerText());
    await closeAll(page);
    compare('open', orig, await save(page));

    const rand = prng(hashStr(game.id));
    let done = 0;
    for (let i = 0; i < clicks; i++) {
      const n = await page.evaluate(P.clickables, -1);
      if (!n) break;
      await page.evaluate(P.clickables, Math.floor(rand() * n));
      await page.waitForTimeout(120);
      await page.evaluate(P.closeDialog);
      done++;
    }
    await closeAll(page);
    compare('play', orig, await save(page));

    // One edit, then a browser slot and a reload.
    const want = structuredClone(orig);
    want.rows[0].debugTitle = EDIT;
    await edit(page);
    compare('edit', want, await save(page));
    await saveDialog(page);
    await page.locator('.mdc-dialog--open button:has(.mdi-content-save)').first().click();
    await page.locator('.mdc-dialog--open button:has(.mdi-play)').first().waitFor({ timeout: 30000 });
    await openEditor(page);
    await saveDialog(page);
    await page.locator('.mdc-dialog--open button:has(.mdi-play)').first().click();
    await page.getByRole('button', { name: /^(yes|ok|confirm|load)$/i }).last().click();
    await page.locator('.lab-ofc-info').first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(500);
    await closeAll(page);
    compare('slot', want, await save(page));
    const res = { status: diffs.length ? 'DIFF' : 'same', clicks: done, diffs, errors: errors.slice(0, 3) };
    if (diffs.length) res.diff = { step: `${diffs.length} fields`, what: diffs[0] };
    return { res, dump: { diffs } };
  } finally { await ctx.close(); }
}

// Through the UI: open the first row's editor and type its debug title.
async function edit(page) {
  const field = page.getByLabel('Debug Title', { exact: true }).first();
  if (!(await field.count())) await page.evaluate(C.clickRowWrench, 0);
  await field.waitFor({ timeout: 10000 });
  await field.fill(EDIT);
  await field.blur();
}

const o = args(process.argv.slice(2));
const editorDir = path.resolve(o.editor || path.join(ROOT, 'ICCPlus/dist'));
const { games } = loadCorpus(o);
const runDir = path.join(WORK, 'runs', 'compat-' + new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(runDir, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
const r = await runSuite({ games, jobs: Number(o.jobs || 5), runDir, one: (g) => check(browser, editorDir, g, Number(o.clicks || 12)) });
await browser.close();
finishSuite(runDir, { editorDir, tier: o.tier || 'quick' }, r, 'a compatibility save changes only what was edited');
