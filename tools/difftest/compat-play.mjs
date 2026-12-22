#!/usr/bin/env node
// Own-engine preview (docs/compat.md): does a game play in the editor's "Play on its own engine" tab exactly as on its
// own page? Games of the corpus that ship an upstream viewer (.difftest/engine-print.json). Per game, the same seeded
// clicks on A = the game's folder as a site, B = the editor: open by link → Play → the sandboxed tab.
//
//   node compat-play.mjs [--editor <editor dist>] [--only <substr>] [--steps 12] [--jobs 5]
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { ROOT, WORK, BASE, MIME, CHROME, CHROME_ARGS, args, play, firstDiff, runSuite, finishSuite } from './lib.mjs';

const GAME = 'https://game.test/g/';
const o = args(process.argv.slice(2));
const editorDir = path.resolve(o.editor || path.join(ROOT, 'ICCPlus/dist'));
const seen = new Set();
const timed = (g) => /"is(Select|Deselect)Delayed":\s*true|"isFadeTransition":\s*true/.test(fs.readFileSync(g.path, 'utf8'));
const games = JSON.parse(fs.readFileSync(path.join(WORK, 'engine-print.json'), 'utf8'))
  .filter((g) => g.status === 'exact' && fs.existsSync(path.join(path.dirname(g.project), 'index.html')) && fs.statSync(g.project).size < 20e6)
  .map((g) => ({ id: path.relative(path.join(ROOT, '..'), path.dirname(g.project)).replace(/[\\/]/g, '__'), path: g.project, dir: path.dirname(g.project), version: g.embedded_version }))
  .filter((g) => !o.only || o.only.split('|').some((s) => g.id.includes(s)))
  // A game that goes on by itself (delays, fades) is caught at another moment every time: only on request.
  .filter((g) => o.tier === 'all' || o.only || !timed(g))
  .filter((g) => o.tier === 'all' || (!seen.has(g.version) && seen.add(g.version))); // one game per engine version

async function enter(page, game) {
  await page.context().route(GAME + '**', (r) => {
    const file = path.join(game.dir, decodeURIComponent(new URL(r.request().url()).pathname.slice(3)) || 'index.html');
    const ok = file.startsWith(game.dir) && fs.existsSync(file) && fs.statSync(file).isFile();
    return r.fulfill({ status: ok ? 200 : 404, headers: { 'access-control-allow-origin': '*' }, contentType: MIME[path.extname(file)] || 'application/octet-stream', body: ok ? fs.readFileSync(file) : '' });
  });
  await page.addInitScript(() => { try { localStorage.setItem('cafeicc-lab', '{"open-from-cafe":true}'); } catch { /* sandbox */ } });
  await page.goto(BASE + 'index.html?lab', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('button', { name: /open cyoa creator/i }).click({ timeout: 30000 });
  await page.waitForSelector('.mdc-drawer, .mdc-top-app-bar');
  await page.evaluate(C.clickNth, ['.mdc-drawer .mdc-deprecated-list-item:has(.mdi-content-save), .mdc-top-app-bar button:has(.mdi-content-save)', 0]);
  await page.locator('.lab-ofc input').fill(GAME);
  await page.locator('.lab-ofc-row button').click();
  const button = page.getByRole('button', { name: /play on its own engine/i });
  await button.waitFor({ timeout: 60000 });
  const popup = page.context().waitForEvent('page');
  await button.click();
  const tab = await popup;
  // The harness's seeded random, as on the game's own page.
  await tab.waitForSelector('iframe', { timeout: 30000 });
  return (await (await tab.$('iframe')).contentFrame());
}

const runDir = path.join(WORK, 'runs', 'play-' + new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(runDir, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: [...CHROME_ARGS, '--disable-features=IsolateSandboxedIframes'] });
const opt = { app: 'viewer', steps: Number(o.steps || 12), seed: 1, loadTimeout: 45000, anyProjectPath: true, ready: P.loadedAny };
const r = await runSuite({ games, jobs: Number(o.jobs || 5), runDir, one: async (g) => {
  const [A, B] = await Promise.all([play(browser, g.dir, g, opt), play(browser, editorDir, g, { ...opt, enter })]);
  A.errors = B.errors = []; // the harness sees script errors of the first tab only
  const status = A.status === 'noload' ? 'noload' : B.status === 'noload' ? 'DIFF' : null;
  const diff = status === 'DIFF' ? { step: 'load', what: `the preview does not load: ${B.why}` } : status ? null : firstDiff(A, B);
  return { res: { status: status || (diff ? 'DIFF' : 'same'), diff }, dump: { A, B } };
} });
await browser.close();
finishSuite(runDir, { editorDir, opt }, r, 'own-engine preview plays like the game page');
