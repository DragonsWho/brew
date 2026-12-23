#!/usr/bin/env node
// Creator UI test (docs/testing.md 3b): the same walk through the editor UI in a reference and a
// candidate build, compared step by step. See README.md in this folder.
//
//   node creator.mjs run --ref <build> --cand <build|dir> [--tier quick|all] [--only <substr>] [--jobs 2] [--shots] [--lists]
//   node creator.mjs probe --build <build|dir> --only <substr> [--verbose]    one build, prints the walk
//
// --lists: only the list dialogs (points, groups, words...), without the walk.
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
import { closeAll, control, openInEditor, tb, walk } from './creator-walk.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, resolveBuild, loadCorpus, openPage, settle, firstValueDiff, runSuite, finishSuite } from './lib.mjs';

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
        await v.page.goto(BASE + 'index.html?classic', { waitUntil: 'domcontentloaded', timeout: 30000 });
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
  // project.json is compared as a project (exportDiff), the images by their bytes.
  const project = zip.file('project.json') ? JSON.parse(await zip.file('project.json').async('string')) : null;
  if (project) delete project.version;
  for (const n of Object.keys(zip.files).filter((n) => !zip.files[n].dir && n !== 'project.json').sort()) {
    out.push(`${n} ${createHash('sha1').update(await zip.file(n).async('nodebuffer')).digest('hex').slice(0, 16)}`);
  }
  return { entries: out, project };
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
  // A plain field, or the text editor (its own setting in the game), where the fields come in order: row title, row text,
  // choice title.
  for (const [label, n] of [['Row Title', 0], ['Choice Title', 2]]) {
    const field = page.locator(`#app .mdc-text-field:has(.mdc-floating-label:text-is("${label}")) input:visible`).first();
    const editor = page.locator('#app .ProseMirror:visible').nth(n);
    const target = (await field.count()) ? field : (await editor.count()) ? editor : null;
    if (ok(label.toLowerCase(), target)) await target.fill(`Test ${label.toLowerCase()}`, { timeout: 5000 });
  }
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

// The lists behind Features and Design (points, groups, words...): clone the first card, give the clone another id, move
// it, delete the next one, make a new one. Then export.
async function listScript(page) {
  const log = [];
  const top = () => page.evaluate(() => { const d = [...document.querySelectorAll('.mdc-dialog--open .mdc-dialog__content')].pop(); if (d) d.scrollTop = 0; });
  const act = async (sel, n, text) => {
    const ok = await page.evaluate(C.clickNth, [sel, n, 'dialog', text]);
    await page.evaluate(C.quiet);
    await top();
    await page.evaluate(C.quiet);
    return ok;
  };
  for (const [icon, text] of [['mdi-tools', null], ['mdi-pencil', '^manage']]) {
    for (let i = 0; i < 12; i++) {
      if (!(await page.evaluate(C.clickNth, [tb(icon), 0]))) break;
      await page.evaluate(C.quiet);
      const entry = await act('.mdc-dialog__content button', i, text);
      if (entry && (await act('.category-slot', 0, '^show all'))) {
        const did = [];
        if (await act('.point-slot .mdi-content-copy', 0)) {
          did.push('clone');
          const id = page.locator('.mdc-dialog--open .point-slot').nth(1).locator('.mdc-text-field').filter({ has: page.locator('.mdc-floating-label', { hasText: /\bId\b/ }) }).locator('input').first();
          await id.fill(`renamed${i}`, { timeout: 5000 });
          await id.press('Tab');
          did.push('rename');
        }
        if (await act('.point-slot .mdi-chevron-right', 1)) did.push('move');
        if (await act('.point-slot .mdi-delete-forever', 1)) did.push('delete');
        if (await act('.mdc-dialog__actions button', 0, '^create new')) did.push('new');
        log.push(`${icon} ${i}: ${did.join(' ')}`);
      }
      await closeAll(page);
      if (!entry) break;
    }
  }
  return { log, json: await exportJson(page) };
}

// One build, one game: the whole walk. Returns the trace.
async function walkGame(browser, buildDir, game, o) {
  const projectBytes = fs.readFileSync(game.path);
  const { ctx, page, errors } = await openPage(browser, buildDir, projectBytes, o.seed, P.seedRandom);
  const trace = { steps: [], errors, status: 'ok', shots: [] };
  const c = control(page);
  try {
    await openInEditor(page, BASE + 'index.html?classic', projectBytes, o.loadTimeout);
  } catch (e) {
    trace.status = 'noload';
    trace.error = String(e).slice(0, 200);
    await ctx.close();
    return trace;
  }
  trace.steps.push({ step: 'load', snap: await settle(page, C.uiSnap, '#app') });
  trace.exportAfterLoad = await exportJson(page);
  c.project = trace.exportAfterLoad;
  const lists = async () => {
    const li = await listScript(page); // an error here is a crash of the run, never a silent "same"
    trace.listLog = li.log;
    trace.exportAfterLists = li.json;
    trace.listErrors = [...errors];
    await ctx.close();
    return trace;
  };
  if (o.lists) return lists();
  trace.webPackage = await exportWebPackage(page, browser, o);
  trace.separateImages = await exportSeparateImages(page);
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
  const ed = await editScript(page);
  trace.editLog = ed.log;
  trace.exportAfterEdit = ed.json || ed;
  const ro = await rowScript(page);
  trace.rowLog = ro.log;
  trace.exportAfterRows = ro.json || ro;
  return lists();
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
  if (!a.json || !b.json) return firstValueDiff(a.json, b.json);
  const kept = new Set();
  JSON.stringify(b.loaded, (_, v) => { if (typeof v === 'string') kept.add(v); return v; });
  const ref = numbered(a.json, idsOf(a.loaded)), cand = numbered(b.json, idsOf(b.loaded));
  const accept = (r, c) => {
    if (!r || !c || typeof r !== 'object' || typeof c !== 'object') return;
    // known-issues #15: upstream's clone of a row with a selected choice counts it, with nothing selected in the clone.
    if (c.currentChoices === 0 && r.currentChoices > 0 && c.objects && ![...r.objects, ...c.objects].some((x) => x.isActive)) r.currentChoices = 0;
    // known-issues #28: upstream leaves what the choice looked like before the play.
    for (const k of ['defaultTemplate', 'defaultWidth']) if (!(k in c)) delete r[k];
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
  const { project: pa, ...wa } = a.webPackage || {}, { project: pb, ...wb } = b.webPackage || {};
  const diff = (key, x = a[key], y = b[key]) => exportDiff({ json: x, loaded: a.exportAfterLoad }, { json: y, loaded: b.exportAfterLoad });
  const dw = firstValueDiff(wa, wb) || diff('', pa, pb);
  if (dw) return { step: 'export web package', what: `package ${dw.path}`, detail: dw };
  const { project: qa, ...sa } = a.separateImages || {}, { project: qb, ...sb } = b.separateImages || {};
  const ds = firstValueDiff(sa, sb) || diff('', qa, qb);
  if (ds) return { step: 'export separate images', what: `zip ${ds.path}`, detail: ds };
  const d1 = diff('exportAfterLoad');
  if (d1) return { step: 'export after load', what: `json ${d1.path}`, detail: d1 };
  const d2 = firstValueDiff(a.editLog, b.editLog) || diff('exportAfterEdit');
  if (d2) return { step: 'export after edit', what: `json ${d2.path}`, detail: d2 };
  const d3 = firstValueDiff(a.rowLog, b.rowLog) || diff('exportAfterRows');
  if (d3) return { step: 'export after row ops', what: `json ${d3.path}`, detail: d3 };
  const d4 = firstValueDiff(a.listLog, b.listLog) || diff('exportAfterLists');
  if (d4) return { step: 'export after list ops', what: `json ${d4.path}`, detail: d4 };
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
  lines.push(`  web package: ${!w.entries ? w.error : `${w.entries.length} files, project ${w.project ? 'yes' : 'no'}, loads ${w.loads}, choices ${w.choices}`}`);
  const si = t.separateImages || {};
  lines.push(`  separate images: ${!si.entries ? si.error : `${si.entries.length} files`}`);
  lines.push(`  edit: ${(t.editLog || []).join(' ')}; export ${ex(t.exportAfterEdit)}`);
  lines.push(`  rows: ${(t.rowLog || []).join(' ')}; export ${ex(t.exportAfterRows)}`);
  lines.push(`  lists: ${(t.listLog || []).join('; ')}; export ${ex(t.exportAfterLists)}`);
  return lines.join('\n');
}

async function cmdProbe(o) {
  const buildDir = resolveBuild(o.build, 'editor');
  const { games } = loadCorpus({ ...o, tier: o.tier || 'all' });
  if (!games.length) throw new Error('probe: no game matches --only');
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const t = await walkGame(browser, buildDir, games[0], { seed: 1, loadTimeout: 45000, lists: !!o.lists });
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
  const opt = { seed: Number(o.seed || 1), loadTimeout: Number(o['load-timeout'] || 45000), shots: !!o.shots, lists: !!o.lists, shotDir: runDir };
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
