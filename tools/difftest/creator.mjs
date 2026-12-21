#!/usr/bin/env node
// Creator UI test (docs/testing.md 3b): the same walk through the editor UI in a reference and a
// candidate build, compared step by step. See README.md in this folder.
//
//   node creator.mjs run --ref <build> --cand <build|dir> [--tier quick|all] [--only <substr>] [--jobs 2] [--shots]
//   node creator.mjs probe --build <build|dir> --only <substr> [--verbose]    one build, prints the walk
//
// Each step opens one UI part (toolbar dialog, Features/Design sub-dialog, row editor, choice editor
// panel, row/choice settings) and records its title, every visible control (label, kind, state) and
// its text. Then the project is exported ("Save to Disk") right after load and after a short edit
// script, and the JSON of both builds is compared. --shots also saves a screenshot per step (report
// only: pixels are not part of the verdict).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import * as C from './creator-page.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, resolveBuild, loadCorpus, openPage, settle, firstValueDiff, runSuite, finishSuite } from './lib.mjs';

const TOOLBAR = '.mdc-drawer, .mdc-top-app-bar';
// Toolbar entry by its icon: a list item in the side drawer (default) or a button in the top bar.
const tb = (icon) => `.mdc-drawer .mdc-deprecated-list-item:has(.${icon}), .mdc-top-app-bar button:has(.${icon})`;

// The walk. Each entry: [step name, async (page, ctl) => snapshot root or undefined to skip].
// ctl gives click helpers bound to the page. A step that cannot find its button records 'absent'.
function walk() {
  const steps = [];
  const add = (name, fn) => steps.push([name, fn]);
  const open = (icon) => async (c) => (await c.click(tb(icon), 0)) && null;
  // Opens a toolbar dialog, then its n-th content button (text filter optional).
  const sub = (icon, i, text, btn = '.mdc-dialog__content button') => async (c) => {
    if (!(await c.click(tb(icon), 0))) return undefined;
    await c.settled();
    return (await c.click(btn, i, 'dialog', text)) ? null : undefined;
  };
  add('Row List', open('mdi-format-list-bulleted'));
  add('Features', open('mdi-tools'));
  for (let i = 0; i < 12; i++) add(`Features > #${i}`, sub('mdi-tools', i));
  add('Design', open('mdi-pencil'));
  for (let i = 0; i < 12; i++) add(`Design > #${i}`, sub('mdi-pencil', i, '^manage'));
  add('Save/Load', open('mdi-content-save'));
  add('Save/Load > Project Stats', sub('mdi-content-save', 0, '^project stats'));
  add('Save/Load > Viewer config', sub('mdi-content-save', 0, null, '.mdc-dialog__content button:has(.mdi-cog)'));
  add('Search Choice', open('mdi-magnify'));
  for (const tab of ['General', 'Advanced', 'Display', 'Fonts']) add(`Global Settings > ${tab}`, sub('mdi-cog', 0, `^${tab}$`, 'button'));
  add('Global Settings > Custom CSS', async (c) => {
    if (!(await c.click(tb('mdi-cog'), 0))) return undefined;
    for (const tab of ['General', 'Advanced', 'Display', 'Fonts']) {
      await c.click('button', 0, 'dialog', `^${tab}$`); await c.settled();
      if (await c.click('button', 0, 'dialog', 'custom css')) return null;
    }
    return undefined;
  });
  add('ID/Title List', open('mdi-clipboard-list'));
  // Row editor of the first row with choices (row toolbar wrench): EditRow + EditObject of its choices.
  const R = '.toolbar:not(.toolbar--row)';
  add('Row edit', async (c) => {
    const r = richestRow(c.project);
    if (r < 0) return undefined;
    return (await c.page.evaluate(C.clickRowWrench, r)) ? '#app' : undefined;
  });
  for (const [name, icon] of [['List of Choices', 'mdi-format-list-bulleted'], ['Row Requirement', 'mdi-key-plus'], ['Row Settings', 'mdi-cog'], ['Create Multiple Choices', 'mdi-file-multiple']]) {
    add(`Row edit > ${name}`, async (c) => (await c.click(`${R} button:has(.${icon})`, 0, '#app')) ? null : undefined);
  }
  add('Row edit > Button Settings', async (c) => (await c.click('#app button', 0, null, '^button settings$')) ? null : undefined);
  // Choice / addon cards: each accordion panel is its own step (they open one at a time).
  // The header is found again after the previous step (nested Functions sub-panels need Functions open).
  const panel = (re, ensure) => async (c) => {
    const ok = await c.page.evaluate(C.clickHeader, [re, ensure]);
    if (!ok) return undefined;
    await c.settled();
    return '[data-uitest-root]';
  };
  for (const name of ['Scores', 'Addons', 'Requirements', 'Groups', 'Design Groups', 'Functions']) add(`Choice > ${name}`, panel(`^${name}:`));
  for (const name of ['This Choice', 'Other Choices', 'Effects', 'Miscellaneous']) add(`Choice > Functions > ${name}`, panel(`^-? ?${name}`, '^Functions:'));
  // An addon card inside the Addons panel has the same Functions block ("This Addon").
  // Addon card inside the Addons panel: its own Functions block, "This Addon" sub-panel.
  add('Addon > Functions > This Addon', async (c) => {
    // Functions exist only on selectable addons: try the Addons panel of each choice card in turn.
    const n = await c.count('#app .smui-accordion__header');
    for (let k = 0; k < Math.min(n, 30); k++) {
      if (!(await c.click('#app .smui-accordion__header', k, null, '^Addons:'))) return undefined;
      await c.settled();
      if ((await c.page.evaluate(C.openAddonFunctions, k)) === 'functions') {
        await c.settled();
        c.addonK = k;
        return (await c.page.evaluate(C.openAddonSub, [k, 'This Addon'])) ? '[data-uitest-root]' : undefined;
      }
    }
    return undefined;
  });
  // The other addon sub-panels: Addons and Functions stay open from the step above (closeAll only closes dialogs).
  for (const name of ['Other Choices', 'Effects', 'Miscellaneous']) {
    add(`Addon > Functions > ${name}`, async (c) => {
      if (c.addonK === undefined) return undefined;
      const ok = await c.page.evaluate(C.openAddonSub, [c.addonK, name]);
      if (!ok) return undefined;
      await c.settled();
      return '[data-uitest-root]';
    });
  }
  add('Choice > Settings', async (c) => (await c.click(`${R} button:has(.mdi-cog)`, 1, '#app')) ? null : undefined);
  add('Choice > Requirement', async (c) => (await c.click(`${R} button:has(.mdi-key-plus)`, 1, '#app')) ? null : undefined);
  return steps;
}

// Row to open in the editor: the one whose choices show the most kinds of panels.
function richestRow(project) {
  const rows = project?.rows || [];
  let best = -1, bestScore = -1;
  rows.forEach((r, i) => {
    const objs = r.objects || [];
    if (!objs.length) return;
    const has = (k) => objs.some((o) => Array.isArray(o[k]) && o[k].length);
    const selAddon = objs.some((o) => (o.addons || []).some((a) => a.isSelectable)) ? 1 : 0;
    const score = ['scores', 'addons', 'requireds', 'groups', 'objectDesignGroups'].filter(has).length + selAddon;
    if (score > bestScore) { best = i; bestScore = score; }
  });
  return best;
}

// "Export Playable Web Package": the editor zips its bundled viewer (public/web_viewer.zip) with the
// project. Recorded: entry list (hashed asset names masked), the packaged project.json, and whether
// the unpacked package loads as a game in a fresh page.
const JSZip = (() => { try { return createRequire(path.join(ROOT, 'ICCPlus/package.json'))('jszip'); } catch { return null; } })();
async function exportWebPackage(page, browser, o) {
  if (!JSZip) return { error: 'jszip not installed' };
  if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) return { error: 'no save button' };
  await page.evaluate(C.quiet);
  const dl = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  const ok = await page.getByRole('button', { name: /export playable web package/i }).click({ timeout: 20000 }).then(() => true, () => false);
  if (!ok) { await closeAll(page); return { error: 'no export button' }; }
  const d = await dl;
  await closeAll(page);
  if (!d) return { error: 'no download' };
  const zip = await JSZip.loadAsync(fs.readFileSync(await d.path()));
  const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort();
  const entries = names.map((n) => n.replace(/[.-][A-Za-z0-9_-]{8}\.(js|css)$/, '.#.$1'));
  const pj = zip.file('project.json');
  const project = pj ? JSON.parse(await pj.async('string')) : null;
  // The baseline packs an upgraded project under its old version stamp; ours says what it is (known-issues #5).
  if (project) delete project.version;
  // Unpack and play the package like a published game.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'webpkg-'));
  try {
    for (const n of names) {
      const f = path.join(dir, n);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, await zip.file(n).async('nodebuffer'));
    }
    let loads = false, choices = 0;
    if (pj) {
      const v = await openPage(browser, dir, fs.readFileSync(path.join(dir, 'project.json')), o.seed, P.seedRandom);
      try {
        await v.page.goto(BASE + 'index.html', { waitUntil: 'domcontentloaded', timeout: 30000 });
        await v.page.waitForFunction(P.loaded, null, { timeout: o.loadTimeout, polling: 200 });
        loads = true;
        choices = (await settle(v.page, P.snapshot)).choices.length;
      } catch { /* loads stays false */ }
      await v.ctx.close();
    }
    return { entries, project, loads, choices };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function closeAll(page) {
  for (let i = 0; i < 6 && (await page.evaluate(C.openDialogs)); i++) {
    await page.keyboard.press('Escape');
    await page.evaluate(C.quiet);
    if (await page.evaluate(C.openDialogs)) { await page.evaluate(C.closeTopDialog); await page.evaluate(C.quiet); }
  }
}

// "Export Project with Separate Images": project.json + one file per image (AppSaveLoad imageSeparation).
// Recorded: every entry name with a hash of its bytes, so naming, dedup and content are all compared.
async function exportSeparateImages(page) {
  if (!JSZip) return { error: 'jszip not installed' };
  if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) return { error: 'no save button' };
  await page.evaluate(C.quiet);
  const dl = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
  const ok = await page.getByRole('button', { name: /export project with separate images/i }).click({ timeout: 20000 }).then(() => true, () => false);
  if (!ok) { await closeAll(page); return { error: 'no export button' }; }
  const d = await dl;
  await closeAll(page);
  if (!d) return { error: 'no download' };
  const zip = await JSZip.loadAsync(fs.readFileSync(await d.path()));
  const out = [];
  for (const n of Object.keys(zip.files).filter((n) => !zip.files[n].dir).sort()) {
    out.push(`${n} ${createHash('sha1').update(await zip.file(n).async('nodebuffer')).digest('hex').slice(0, 16)}`);
  }
  return { entries: out };
}

async function exportJson(page) {
  if (!(await page.evaluate(C.clickNth, [tb('mdi-content-save'), 0]))) return { error: 'no save button' };
  await page.evaluate(C.quiet);
  // The download wait must never be left unhandled: a rejected dangling promise kills the run.
  const dl = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
  const ok = await page.getByRole('button', { name: /save to disk/i }).click({ timeout: 20000 }).then(() => true, () => false);
  if (!ok) { await closeAll(page); return { error: 'no Save to Disk' }; }
  const d = await dl;
  if (!d) { await closeAll(page); return { error: 'no download' }; }
  const txt = fs.readFileSync(await d.path(), 'utf8');
  await closeAll(page);
  return JSON.parse(txt);
}

// Short edit script through the UI: new row at the top, new choice in it, title typed, export.
async function editScript(page) {
  const log = [];
  const ok = (name, v) => { log.push(`${name}:${v ? 'ok' : 'absent'}`); return v; };
  if (!ok('new row', await page.evaluate(C.clickNth, [tb('mdi-folder-plus'), 0]))) return { log };
  await page.evaluate(C.quiet);
  ok('row edit', await page.evaluate(C.clickNth, ['.toolbar--row button.mdi-wrench', 0]));
  await page.evaluate(C.quiet);
  ok('new choice', await page.evaluate(C.clickNth, ['.toolbar:not(.toolbar--row) button:has(.mdi-file-plus)', 0, '#app']));
  await page.evaluate(C.quiet);
  const title = page.locator('#app .mdc-text-field:has(.mdc-floating-label:text-is("Row Title")) input').first();
  if (ok('row title', await title.count())) await title.fill('Test row title');
  const ctitle = page.locator('#app .mdc-text-field:has(.mdc-floating-label:text-is("Choice Title")) input').first();
  if (ok('choice title', await ctitle.count())) await ctitle.fill('Test choice title');
  await page.evaluate(C.quiet);
  return { log, json: await exportJson(page) };
}

// Row toolbar operations (CreatorMain / store/editor/rows.ts): clone, move down/up, delete (confirm dialog
// when the game has checkDeleteRow), copy + paste through the row context menu. Then export.
async function rowScript(page) {
  const log = [];
  const ok = (name, v) => { log.push(`${name}:${v ? 'ok' : 'absent'}`); return v; };
  const rowBtn = (icon, k) => page.evaluate(C.clickNth, [`.toolbar--row button.${icon}`, k]);
  const wait = () => page.evaluate(C.quiet);
  ok('clone row 0', await rowBtn('mdi-content-copy', 0)); await wait();
  ok('move row 1 down', await rowBtn('mdi-chevron-down', 1)); await wait();
  ok('move row 2 up', await rowBtn('mdi-chevron-up', 2)); await wait();
  ok('delete row 0', await rowBtn('mdi-delete-forever', 0)); await wait();
  const accept = page.locator('.mdc-dialog--open button[data-mdc-dialog-action="accept"]').first();
  if (await accept.count()) { await accept.click({ timeout: 5000 }).catch(() => {}); log.push('confirm:ok'); await wait(); }
  const menuItem = async (k, text) => {
    const b = page.locator('.toolbar--row button.mdi-content-copy').nth(k);
    if (!(await b.count())) return false;
    await b.click({ button: 'right', timeout: 5000 }).catch(() => {});
    await wait();
    const it = page.locator('.mdc-menu-surface--open .mdc-deprecated-list-item', { hasText: new RegExp(`^\\s*${text}\\s*$`) }).first();
    if (!(await it.count())) return false;
    await it.click({ timeout: 5000 }).catch(() => {});
    await wait();
    return true;
  };
  ok('copy row 0', await menuItem(0, 'Copy'));
  ok('paste after row 1', await menuItem(1, 'Paste'));
  await closeAll(page);
  return { log, json: await exportJson(page) };
}

// One build, one game: the whole walk. Returns the trace.
async function walkGame(browser, buildDir, game, o) {
  const projectBytes = fs.readFileSync(game.path);
  const { ctx, page, errors } = await openPage(browser, buildDir, projectBytes, o.seed, P.seedRandom);
  const trace = { steps: [], errors, status: 'ok', shots: [] };
  const c = {
    click: (sel, n, scope, text) => page.evaluate(C.clickNth, [sel, n, scope, text]),
    count: (sel, scope) => page.evaluate(C.countVisible, [sel, scope]),
    settled: () => page.evaluate(C.quiet),
    page,
    project: null,
  };
  try {
    await page.goto(BASE + 'index.html', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByRole('button', { name: /open cyoa creator/i }).click({ timeout: 30000 });
    await page.waitForSelector(TOOLBAR, { timeout: 15000 });
    if (!(await c.click(tb('mdi-content-save'), 0))) throw new Error('no save/load');
    await page.locator('.mdc-dialog--open input[type=file][accept*=".json"]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: projectBytes });
    await page.waitForFunction(() => document.querySelectorAll('.toolbar--row').length > 0, null, { timeout: o.loadTimeout, polling: 200 });
    await closeAll(page);
  } catch (e) {
    trace.status = 'noload';
    trace.error = String(e).slice(0, 200);
    await ctx.close();
    return trace;
  }
  trace.steps.push({ step: 'load', snap: await settle(page, C.uiSnap, '#app') });
  trace.exportAfterLoad = await exportJson(page).catch((e) => ({ error: String(e).slice(0, 200) }));
  c.project = trace.exportAfterLoad;
  trace.webPackage = await exportWebPackage(page, browser, o).catch((e) => ({ error: String(e).slice(0, 200) }));
  trace.separateImages = await exportSeparateImages(page).catch((e) => ({ error: String(e).slice(0, 200) }));
  for (const [name, fn] of walk()) {
    const nErr = errors.length;
    let root;
    try { root = await fn(c); } catch (e) { root = undefined; }
    const snap = root === undefined ? 'absent' : await settle(page, C.uiSnap, root);
    if (o.shots && snap !== 'absent') {
      const f = path.join(o.shotDir, `${game.id}.${o.side}.${trace.steps.length}.png`);
      await page.screenshot({ path: f }).catch(() => {});
      trace.shots.push(f);
    }
    trace.steps.push({ step: name, snap, errors: errors.slice(nErr) });
    await closeAll(page);
  }
  const ed = await editScript(page).catch((e) => ({ error: String(e).slice(0, 200) }));
  trace.editLog = ed.log;
  trace.exportAfterEdit = ed.json || ed;
  const ro = await rowScript(page).catch((e) => ({ error: String(e).slice(0, 200) }));
  trace.rowLog = ro.log;
  trace.exportAfterRows = ro.json || ro;
  await ctx.close();
  return trace;
}

// An exported project in comparable form: ids made during the walk are numbered in order of appearance (the two builds
// draw a different count of random ones), `known` holds the ids of the project as it was loaded.
const idsOf = (json) => { const ids = new Set(); JSON.stringify(json, (k, v) => { if ((k === 'id' || k === 'idx') && v) ids.add(v); return v; }); return ids; };
function numbered(json, known) {
  const made = new Map();
  for (const id of idsOf(json)) if (!known.has(id)) made.set(id, `new#${made.size}`);
  return JSON.parse(JSON.stringify(json), (_, v) => made.get(v) ?? v);
}
const plain = (html) => html.replace(/<[^>]*>|&nbsp;|\s/g, '');

// First difference of two exports that is not one of our fixes (docs/known-issues.md): the baseline rewrites texts when
// a row editor opens (ours keeps the string of the file) and turns "nothing selected" into "at least 0" (#5).
function exportDiff(a, b) {
  const kept = new Set();
  JSON.stringify(b.loaded, (_, v) => { if (typeof v === 'string') kept.add(v); return v; });
  const ref = numbered(a.json, idsOf(a.loaded)), cand = numbered(b.json, idsOf(b.loaded));
  const accept = (r, c) => {
    if (!r || !c || typeof r !== 'object' || typeof c !== 'object') return;
    for (const k of Object.keys(c)) {
      if (typeof c[k] === 'string' && typeof r[k] === 'string') {
        const text = c[k] !== r[k] && kept.has(c[k]) && plain(c[k]) === plain(r[k]);
        const none = /^selFrom/.test(c.type) && !Number(c.reqPoints) && { operator: '2>4', selFromOperators: '1>3' }[k] === `${r[k]}>${c[k]}`;
        if (text || none) r[k] = c[k];
      } else accept(r[k], c[k]);
    }
  };
  accept(ref, cand);
  return firstValueDiff(ref, cand);
}

function compare(a, b) {
  if (a.status !== b.status) return { step: 'load', what: `status ${a.status} vs ${b.status}` };
  if (a.status !== 'ok') return null;
  for (let i = 0; i < Math.max(a.steps.length, b.steps.length); i++) {
    const x = a.steps[i], y = b.steps[i];
    if (!x || !y) return { step: i, what: 'walk length differs' };
    const d = firstValueDiff(x.snap, y.snap);
    if (d) return { step: x.step, what: `ui ${d.path}`, detail: d };
    const e = firstValueDiff(x.errors, y.errors);
    if (e) return { step: x.step, what: 'page errors differ', detail: e };
  }
  const { project: pa, ...wa } = a.webPackage, { project: pb, ...wb } = b.webPackage;
  const diff = (key, x = a[key], y = b[key]) => exportDiff({ json: x, loaded: a.exportAfterLoad }, { json: y, loaded: b.exportAfterLoad });
  const dw = firstValueDiff(wa, wb) || diff('', pa, pb);
  if (dw) return { step: 'export web package', what: `package ${dw.path}`, detail: dw };
  const ds = firstValueDiff(a.separateImages, b.separateImages);
  if (ds) return { step: 'export separate images', what: `zip ${ds.path}`, detail: ds };
  const d1 = diff('exportAfterLoad');
  if (d1) return { step: 'export after load', what: `json ${d1.path}`, detail: d1 };
  const d2 = firstValueDiff(a.editLog, b.editLog) || diff('exportAfterEdit');
  if (d2) return { step: 'export after edit', what: `json ${d2.path}`, detail: d2 };
  const d3 = firstValueDiff(a.rowLog, b.rowLog) || diff('exportAfterRows');
  if (d3) return { step: 'export after row ops', what: `json ${d3.path}`, detail: d3 };
  return null;
}

function summarize(t) {
  const lines = [`status ${t.status}${t.error ? ' ' + t.error : ''}; errors ${t.errors.length}`];
  for (const s of t.steps || []) {
    const snap = s.snap;
    lines.push(snap === 'absent' ? `  ${s.step}: absent` : `  ${s.step}: "${snap.title}" dialogs ${snap.dialogs}, controls ${snap.controls?.length}, text ${snap.text?.length}${s.errors?.length ? ', ERR ' + s.errors[0] : ''}`);
  }
  const ex = (j) => (j && j.rows ? `rows ${j.rows.length}` : JSON.stringify(j)?.slice(0, 120));
  lines.push(`  export after load: ${ex(t.exportAfterLoad)}`);
  const w = t.webPackage || {};
  lines.push(`  web package: ${w.error || `${w.entries.length} files, project ${w.project ? 'yes' : 'no'}, loads ${w.loads}, choices ${w.choices}`}`);
  const si = t.separateImages || {};
  lines.push(`  separate images: ${si.error || `${si.entries.length} files`}`);
  lines.push(`  edit: ${(t.editLog || []).join(' ')}; export ${ex(t.exportAfterEdit)}`);
  lines.push(`  rows: ${(t.rowLog || []).join(' ')}; export ${ex(t.exportAfterRows)}`);
  return lines.join('\n');
}

async function cmdProbe(o) {
  const buildDir = resolveBuild(o.build, 'editor');
  const { games } = loadCorpus({ ...o, tier: o.tier || 'all' });
  if (!games.length) throw new Error('probe: no game matches --only');
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const t = await walkGame(browser, buildDir, games[0], { seed: 1, loadTimeout: 45000 });
  await browser.close();
  console.log(games[0].id);
  console.log(summarize(t));
  if (o.verbose) fs.writeFileSync(path.join(WORK, 'creator-probe.json'), JSON.stringify(t, null, 1));
}

// Compares the saved traces of a run again (after a change of compare()): creator.mjs again --run <dir>
function cmdAgain(o) {
  for (const f of fs.readdirSync(o.run).filter((f) => f.endsWith('.json') && f !== 'report.json')) {
    const t = JSON.parse(fs.readFileSync(path.join(o.run, f), 'utf8'));
    const d = t.ref && compare(t.ref, t.cand);
    console.log(f, d ? `DIFF ${d.step}: ${d.what} ${JSON.stringify(d.detail)?.slice(0, 300)}` : 'same');
  }
}

async function cmdRun(o) {
  const ref = resolveBuild(o.ref, 'editor');
  const cand = resolveBuild(o.cand, 'editor');
  const { games, tier } = loadCorpus(o);
  const jobs = Number(o.jobs || 2);
  const runDir = path.join(WORK, 'runs', 'creator-' + new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });
  const opt = { seed: Number(o.seed || 1), loadTimeout: Number(o['load-timeout'] || 45000), shots: !!o.shots, shotDir: runDir };
  console.log(`creator [${tier}]: ${games.length} games, ${jobs} jobs\n  ref  ${ref}\n  cand ${cand}`);
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const r = await runSuite({ games, jobs, runDir, keep: !!o.keep, one: async (g) => {
    const [a, b] = await Promise.all([walkGame(browser, ref, g, { ...opt, side: 'ref' }), walkGame(browser, cand, g, { ...opt, side: 'cand' })]);
    const diff = compare(a, b);
    return { res: { status: diff ? 'DIFF' : a.status === 'noload' ? 'noload' : 'same', steps: a.steps.filter((s) => s.snap !== 'absent').length, errors: a.errors.length, diff }, dump: { ref: a, cand: b } };
  } });
  await browser.close();
  finishSuite(runDir, { ref, cand, tier }, r, `${r.results.reduce((s, x) => s + (x.steps || 0), 0)} UI steps compared`);
}

// A stray rejection in one game must not kill the whole run: log it, the game still reports.
process.on('unhandledRejection', (e) => console.error('unhandled rejection:', String(e).slice(0, 200)));

const o = args(process.argv.slice(2));
const table = { run: cmdRun, probe: cmdProbe, again: cmdAgain };
if (!table[o._[0]]) {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).join('\n'));
  process.exit(2);
}
await table[o._[0]](o);
