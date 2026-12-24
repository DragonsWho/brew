#!/usr/bin/env node
// Viewer extras (docs/testing.md 3c): build save -> reload -> load, build form, backpack and
// "Download Image", in a reference and a candidate viewer build, compared. See README.md.
//
//   node extras.mjs run --ref <build> --cand <build|dir> [--tier quick|all] [--only <substr>] [--jobs 3] [--clicks 8]
//   node extras.mjs probe --build <build|dir> --only <substr>       one build, prints the walk
//
// Per game: load, a few seeded clicks (as difftest), snapshot; save to slot 1 through the side menu;
// build form; backpack dialog + "Download Image" (download caught, page errors recorded); reload;
// load slot 1; snapshot again. Compared: every step between builds, and inside each build whether
// the state after load equals the state before save ("roundtrip").
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, resolveBuild, loadCorpus, openPage, settle, prng, hashStr, firstValueDiff, runSuite, finishSuite } from './lib.mjs';

const MENU_BTN = 'button.pointbar-icons:has(.mdi-format-list-checks)';
const item = (icon) => `.mdc-drawer .mdc-deprecated-list-item:has(.${icon})`;

// Save slots show the save time: mask dates/times so two runs compare.
function mask(snap) {
  const m = (s) => String(s)
    .replace(/\b\d{1,4}[./-]\d{1,2}[./-]\d{1,4}\b/g, '#date')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?(\s?[AaPp]\.?[Mm]\.?)?/g, '#time');
  return JSON.parse(m(JSON.stringify(snap)));
}

async function closeAll(page) {
  for (let i = 0; i < 6 && (await page.evaluate(C.openDialogs)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    if (await page.evaluate(C.openDialogs)) { await page.evaluate(C.closeTopDialog); await page.waitForTimeout(250); }
  }
  await page.keyboard.press('Escape'); // our windows; side menu; its text stays in the page until the closing animation ends
  await page.waitForFunction(() => ![...document.querySelectorAll('.mdc-drawer--modal')].some((d) => d.getClientRects().length), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(100);
}

const click = (page, sel, n = 0, scope, text) => page.evaluate(C.clickNth, [sel, n, scope, text]);

async function openMenuItem(page, icon) {
  if (!(await click(page, MENU_BTN))) return false;
  await page.waitForTimeout(400);
  const ok = await click(page, item(icon));
  await page.waitForTimeout(500);
  return ok;
}

// The windows of the player are ours since 2026-12 (core/player); the reference may still have those of ICC Plus.
const hasOurs = (page) => page.evaluate(() => !!document.querySelector('.pointbar-icons[aria-label="Builds"]'));
const press = (page, name) => page.getByRole('dialog').getByRole('button', { name, exact: true }).first().click({ timeout: 3000 }).then(() => true, () => false);

async function loaded(page, o) {
  await page.goto(BASE + 'index.html?classic', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(P.loaded, null, { timeout: o.loadTimeout, polling: 200 });
}

async function walkGame(browser, buildDir, game, o) {
  const projectBytes = fs.readFileSync(game.path);
  const { ctx, page, errors } = await openPage(browser, buildDir, projectBytes, o.seed, P.seedRandom);
  const t = { status: 'ok', steps: [], errors };
  const step = async (name, fn) => {
    const nErr = errors.length;
    let snap;
    try { snap = await fn(); } catch (e) { snap = { error: String(e).slice(0, 120) }; }
    t.steps.push({ step: name, snap: snap === undefined ? 'absent' : mask(snap), errors: errors.slice(nErr) });
  };
  try { await loaded(page, o); } catch { t.status = 'noload'; await ctx.close(); return t; }
  // A few seeded clicks so the build has something in it.
  const rnd = prng(hashStr(game.id) ^ o.seed);
  let snap = await settle(page, P.snapshot);
  for (let i = 0; i < o.clicks; i++) {
    if (snap.dialogs.length) await page.evaluate(P.closeDialog);
    else {
      const n = await page.evaluate(P.clickables);
      if (!n) break;
      await page.evaluate(P.clickables, Math.floor(rnd() * n));
    }
    snap = await settle(page, P.snapshot);
  }
  await closeAll(page);
  const before = await settle(page, P.snapshot);
  t.steps.push({ step: 'before save', snap: before, errors: [] });

  const ours = await hasOurs(page);
  await step('Save slot 1', async () => {
    if (ours) {
      await page.getByRole('button', { name: 'Builds', exact: true }).click();
      if (!(await press(page, 'Save in this browser'))) return { saved: false };
      await page.getByRole('dialog').getByRole('listitem').first().waitFor({ timeout: 3000 });
      return { saved: true };
    }
    if (!(await openMenuItem(page, 'mdi-content-save'))) return undefined;
    if (!before.active?.length && !(await page.evaluate(() => window.debugApp?.rows.some((row) => row.objects.some((it) => it.isActive))))) return { saved: false };
    if (!(await click(page, '.mdc-dialog__content button:has(.mdi-content-save)', 0, 'dialog'))) return undefined;
    await page.waitForTimeout(800);
    return { saved: true };
  });
  await closeAll(page);
  await step('Backpack', async () => (await click(page, 'button[aria-label="Open Backpack Window"]')) ? page.waitForTimeout(700).then(() => page.locator('#backpackDialog').innerText()).then((text) => text.replace(/\s+/g, ' ')) : undefined);
  await step('Backpack > Download Image', async () => {
    if (!(await page.locator('#backpackDialog').count())) return undefined;
    const dl = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
    if (!(ours ? await press(page, 'Save as a picture') : await click(page, 'button', 0, 'dialog', 'download image'))) return undefined;
    const d = await dl;
    return { download: !!d, name: d ? d.suggestedFilename().replace(/\d+/g, '#') : null };
  });
  await closeAll(page);
  // Reload: fresh state, then load slot 1 back.
  try { await loaded(page, o); } catch { t.steps.push({ step: 'reload', snap: 'noload', errors: [] }); await ctx.close(); return t; }
  // Brew offers to go on from the visit before (player.mjs has a test of it).
  await page.addStyleTag({ content: '.go-on { display:none !important; }' });
  await step('after reload', () => settle(page, P.snapshot));
  await step('Load slot 1', async () => {
    if (ours) {
      await page.getByRole('button', { name: 'Builds', exact: true }).click();
      if (!(await press(page, 'Load')) || !(await page.getByRole('dialog').getByRole('listitem').count())) { await closeAll(page); return { slot: 'empty' }; }
      await page.waitForTimeout(800);
      await closeAll(page);
      return settle(page, P.snapshot);
    }
    if (!(await openMenuItem(page, 'mdi-content-save'))) return undefined;
    if (!(await click(page, '.mdc-dialog__content button:has(.mdi-play)', 0, 'dialog'))) return { slot: 'empty' };
    await page.waitForTimeout(400);
    await click(page, '.mdc-dialog__actions button', 0, 'dialog', '^ok$');
    await page.waitForTimeout(800);
    await closeAll(page);
    return settle(page, P.snapshot);
  });
  const after = t.steps[t.steps.length - 1].snap;
  t.roundtrip = typeof after === 'object' && !after.slot && !after.error ? (firstValueDiff(before, after) || 'same') : 'n/a';
  await ctx.close();
  return t;
}

function compare(a, b) {
  if (a.status !== b.status) return { step: 'load', what: `status ${a.status} vs ${b.status}` };
  for (let i = 0; i < Math.max(a.steps.length, b.steps.length); i++) {
    const x = a.steps[i], y = b.steps[i];
    if (!x || !y) return { step: i, what: 'walk length differs' };
    const d = firstValueDiff(x.snap, y.snap);
    if (d) return { step: x.step, what: `ui ${d.path}`, detail: d };
    const e = firstValueDiff(x.errors, y.errors);
    if (e) return { step: x.step, what: 'page errors differ', detail: e };
  }
  const r = firstValueDiff(a.roundtrip, b.roundtrip);
  if (r) return { step: 'roundtrip', what: 'roundtrip differs', detail: r };
  return null;
}

function summarize(t) {
  const L = [`status ${t.status}; errors ${t.errors.length}; roundtrip ${typeof t.roundtrip === 'string' ? t.roundtrip : JSON.stringify(t.roundtrip).slice(0, 160)}`];
  for (const s of t.steps) {
    const v = s.snap;
    const d = typeof v !== 'object' ? v : v.title !== undefined ? `"${v.title}" controls ${v.controls?.length}` : v.choices ? `choices ${v.choices.length}, bar ${v.pointBar}` : JSON.stringify(v).slice(0, 100);
    L.push(`  ${s.step}: ${d}${s.errors.length ? ', ERR ' + s.errors[0] : ''}`);
  }
  return L.join('\n');
}

async function cmdProbe(o) {
  const buildDir = resolveBuild(o.build, 'viewer');
  const { games } = loadCorpus({ ...o, tier: o.tier || 'all' });
  if (!games.length) throw new Error('probe: no game matches --only');
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const t = await walkGame(browser, buildDir, games[0], { seed: 1, loadTimeout: 45000, clicks: Number(o.clicks || 8) });
  await browser.close();
  console.log(games[0].id + '\n' + summarize(t));
}

async function cmdRun(o) {
  const ref = resolveBuild(o.ref, 'viewer');
  const cand = resolveBuild(o.cand, 'viewer');
  const { games, tier } = loadCorpus(o);
  const jobs = Number(o.jobs || 3);
  const runDir = path.join(WORK, 'runs', 'extras-' + new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });
  const opt = { seed: Number(o.seed || 1), loadTimeout: Number(o['load-timeout'] || 45000), clicks: Number(o.clicks || 8) };
  console.log(`extras [${tier}]: ${games.length} games, ${jobs} jobs\n  ref  ${ref}\n  cand ${cand}`);
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const r = await runSuite({ games, jobs, runDir, keep: !!o.keep, line: (x) => ` roundtrip ${x.roundtrip}`, one: async (g) => {
    const [a, b] = await Promise.all([walkGame(browser, ref, g, opt), walkGame(browser, cand, g, opt)]);
    const diff = compare(a, b);
    const roundtrip = a.roundtrip === 'same' || a.roundtrip === 'n/a' ? a.roundtrip : 'changed';
    return { keep: roundtrip === 'changed', res: { status: diff ? 'DIFF' : a.status === 'noload' ? 'noload' : 'same', roundtrip, steps: a.steps.filter((s) => s.snap !== 'absent').length, diff }, dump: { ref: a, cand: b } };
  } });
  await browser.close();
  finishSuite(runDir, { ref, cand, tier }, r, `roundtrip changed in ref ${r.results.filter((x) => x.roundtrip === 'changed').length}`);
}

process.on('unhandledRejection', (e) => console.error('unhandled rejection:', String(e).slice(0, 200)));
const o = args(process.argv.slice(2));
const table = { run: cmdRun, probe: cmdProbe };
if (!table[o._[0]]) {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).join('\n'));
  process.exit(2);
}
await table[o._[0]](o);
