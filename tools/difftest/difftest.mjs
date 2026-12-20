#!/usr/bin/env node
// Differential test for the cafeicc refactor. See README.md in this folder.
//
//   node difftest.mjs corpus --from <dir> [--from <dir>] [--max-mb 5]
//   node difftest.mjs build <git-ref> [--name <name>]
//   node difftest.mjs run --ref <build> --cand <build|dir> [--app viewer|editor] [--tier quick|all] [--steps 25] [--jobs 6] [--seed 1] [--only <substr>] [--keep]
//
// A <build> is a name under .difftest/builds/ (holding viewer/ and editor/) or a path to a built dist/ of the chosen app.
// --app viewer (default): the standalone viewer fetches project.json. --app editor: the editor's "Open CYOA Viewer" loads it from a file.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
// .difftest/ is shared by all worktrees: it lives next to the main worktree (git common dir).
const MAIN_ROOT = (() => {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
    return path.dirname(common);
  } catch { return ROOT; }
})();
const WORK = process.env.DIFFTEST_WORK || path.join(MAIN_ROOT, '.difftest');
const BASE = 'http://icc.test/';
const CHROME = process.env.DIFFTEST_CHROME || '/data/codex-cache/ms-playwright/chromium-1208/chrome-linux64/chrome';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      if (k in out) out[k] = [].concat(out[k], v);
      else out[k] = v;
    } else out._.push(a);
  }
  return out;
}

// ---------- corpus ----------

function readVersion(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(400);
  fs.readSync(fd, buf, 0, 400, 0);
  fs.closeSync(fd);
  const m = buf.toString('utf8').match(/"(?:version|appVersion)"\s*:\s*"([^"]+)"/);
  return m ? m[1] : null;
}

function walk(dir, depth, out) {
  if (depth < 0) return;
  let ents;
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, depth - 1, out);
    else if (e.name === 'project.json') out.push(p);
  }
}

function cmdCorpus(o) {
  const dirs = [].concat(o.from || []);
  if (!dirs.length) throw new Error('corpus: --from <dir> required');
  const maxBytes = Number(o['max-mb'] || 5) * 1e6;
  const files = [];
  for (const d of dirs) walk(path.resolve(d), 4, files);
  const games = [];
  for (const f of files) {
    const v = readVersion(f);
    if (!v || !v.startsWith('2.')) continue;
    const size = fs.statSync(f).size;
    if (size > maxBytes) continue;
    games.push({ id: path.relative(path.resolve(dirs[0]), path.dirname(f)).replace(/[\/]/g, '__') || path.basename(path.dirname(f)), path: f, version: v, size });
  }
  games.sort((a, b) => a.id.localeCompare(b.id));
  // quick tier: per minor version, small / median / large
  const byMinor = {};
  for (const g of games) (byMinor[g.version.split('.').slice(0, 2).join('.')] ||= []).push(g);
  const quick = new Set();
  for (const list of Object.values(byMinor)) {
    const s = [...list].sort((a, b) => a.size - b.size);
    for (const q of [0.1, 0.5, 0.9]) quick.add(s[Math.min(s.length - 1, Math.floor(q * s.length))].id);
  }
  for (const g of games) g.quick = quick.has(g.id);
  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(path.join(WORK, 'corpus.json'), JSON.stringify(games, null, 1));
  console.log(`corpus: ${games.length} games (ICC+ 2.x, <= ${maxBytes / 1e6} MB), quick tier ${quick.size} -> .difftest/corpus.json`);
}

// ---------- build ----------

function sh(cmd, argv, cwd) {
  execFileSync(cmd, argv, { cwd, stdio: 'inherit', env: process.env });
}

function cmdBuild(o) {
  const ref = o._[1];
  if (!ref) throw new Error('build: <git-ref> required');
  const sha = execFileSync('git', ['rev-parse', '--short', ref], { cwd: ROOT }).toString().trim();
  const name = o.name || `${ref.replace(/[^\w.-]/g, '_')}-${sha}`;
  const out = path.join(WORK, 'builds', name);
  const src = path.join(WORK, 'src', sha);
  if (!fs.existsSync(src)) sh('git', ['worktree', 'add', '--detach', src, sha], ROOT);
  for (const [app, dir] of [['viewer', 'ICCPlus_Viewer'], ['editor', 'ICCPlus']]) {
    if (fs.existsSync(path.join(out, app, 'index.html'))) { console.log(`build: ${name}/${app} already exists`); continue; }
    const appDir = path.join(src, dir);
    sh('npm', ['install', '--no-audit', '--no-fund'], appDir);
    sh('npm', ['run', 'build'], appDir);
    fs.mkdirSync(out, { recursive: true });
    fs.cpSync(path.join(appDir, 'dist'), path.join(out, app), { recursive: true });
    console.log(`build: ${name}/${app} -> ${path.relative(ROOT, path.join(out, app))}`);
  }
}

function resolveBuild(b, app) {
  if (!b) throw new Error('run: --ref and --cand required');
  const named = path.join(WORK, 'builds', b, app);
  if (fs.existsSync(path.join(named, 'index.html'))) return named;
  const p = path.resolve(b);
  if (fs.existsSync(path.join(p, 'index.html'))) return p;
  throw new Error(`no viewer build at ${b}`);
}

// ---------- run ----------

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

async function settle(page, maxMs = 6000) {
  let last = '';
  let same = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = JSON.stringify(await page.evaluate(P.snapshot));
    if (s === last) { if (++same >= 3) return JSON.parse(s); } else { same = 0; last = s; }
    await page.waitForTimeout(150);
  }
  return JSON.parse(last);
}

// Plays one game in one build. Returns the trace: one snapshot per step.
async function play(browser, buildDir, game, o) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  const errors = [];
  const projectBytes = fs.readFileSync(game.path);
  await ctx.route('**/*', async (route) => {
    const url = route.request().url();
    if (!url.startsWith(BASE)) return route.abort();
    const rel = decodeURIComponent(new URL(url).pathname.slice(1)) || 'index.html';
    if (rel === 'project.json') return route.fulfill({ status: 200, contentType: 'application/json', body: projectBytes });
    const file = path.join(buildDir, rel);
    if (!file.startsWith(buildDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: MIME[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
  await page.addInitScript(P.seedRandom, o.seed);
  const trace = { steps: [], errors, status: 'ok' };
  try {
    await page.goto(BASE + 'index.html', { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (o.app === 'editor') {
      await page.getByRole('button', { name: /open cyoa viewer/i }).click({ timeout: 30000 });
      await page.locator('input[type=file][accept*=".json"]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: projectBytes });
      await page.waitForFunction(P.loadedEditor, null, { timeout: o.loadTimeout, polling: 200 });
    } else {
      await page.waitForFunction(P.loaded, null, { timeout: o.loadTimeout, polling: 200 });
    }
  } catch {
    trace.status = 'noload';
    await ctx.close();
    return trace;
  }
  const rnd = prng(hashStr(game.id) ^ o.seed);
  let snap = await settle(page);
  trace.steps.push({ action: 'load', snap });
  for (let i = 0; i < o.steps; i++) {
    let action;
    if (snap.dialogs.length) {
      action = 'dialog:' + (await page.evaluate(P.closeDialog));
    } else {
      const n = await page.evaluate(P.clickables);
      if (!n) { action = 'stuck'; trace.steps.push({ action, snap }); break; }
      const k = Math.floor(rnd() * n);
      await page.evaluate(P.clickables, k);
      action = `click ${k}/${n}`;
    }
    snap = await settle(page);
    trace.steps.push({ action, snap });
  }
  await ctx.close();
  return trace;
}

function firstDiff(a, b) {
  if (a.status !== b.status) return { step: -1, what: `status ${a.status} vs ${b.status}` };
  const n = Math.max(a.steps.length, b.steps.length);
  for (let i = 0; i < n; i++) {
    const x = a.steps[i], y = b.steps[i];
    if (!x || !y) return { step: i, what: 'trace length differs' };
    if (x.action !== y.action) return { step: i, what: `action ${x.action} vs ${y.action}` };
    for (const k of ['choices', 'addons', 'pointBar', 'dialogs', 'text']) {
      const s = JSON.stringify(x.snap[k]), t = JSON.stringify(y.snap[k]);
      if (s !== t) {
        let detail = '';
        if (Array.isArray(x.snap[k])) {
          const xs = new Set(x.snap[k]), ys = new Set(y.snap[k]);
          const onlyRef = x.snap[k].filter((v) => !ys.has(v)).slice(0, 5);
          const onlyCand = y.snap[k].filter((v) => !xs.has(v)).slice(0, 5);
          detail = `ref-only ${JSON.stringify(onlyRef)} cand-only ${JSON.stringify(onlyCand)}`;
        } else detail = `${s} vs ${t}`;
        return { step: i, what: `${k} after "${x.action}"`, detail: detail.slice(0, 600) };
      }
    }
  }
  if (JSON.stringify(a.errors) !== JSON.stringify(b.errors)) return { step: -1, what: 'page errors differ', detail: JSON.stringify([a.errors.slice(0, 3), b.errors.slice(0, 3)]).slice(0, 600) };
  return null;
}

async function cmdRun(o) {
  const app = o.app || 'viewer';
  if (!['viewer', 'editor'].includes(app)) throw new Error('--app viewer|editor');
  const ref = resolveBuild(o.ref, app);
  const cand = resolveBuild(o.cand, app);
  const corpusFile = path.join(WORK, 'corpus.json');
  if (!fs.existsSync(corpusFile)) throw new Error('no corpus: run `corpus --from <dir>` first');
  let games = JSON.parse(fs.readFileSync(corpusFile, 'utf8'));
  const tier = o.tier || 'quick';
  if (tier === 'quick') games = games.filter((g) => g.quick);
  if (o.only) games = games.filter((g) => g.id.includes(o.only));
  const opt = { app, steps: Number(o.steps || 25), seed: Number(o.seed || 1), loadTimeout: Number(o['load-timeout'] || 45000) };
  const jobs = Number(o.jobs || 4);
  const runDir = path.join(WORK, 'runs', new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });
  console.log(`run [${app}]: ${games.length} games, ${opt.steps} steps, seed ${opt.seed}, ${jobs} jobs\n  ref  ${ref}\n  cand ${cand}`);
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=user-gesture-required'] });
  const results = [];
  let next = 0, done = 0;
  async function worker() {
    while (next < games.length) {
      const g = games[next++];
      const t0 = Date.now();
      let res;
      try {
        const [a, b] = await Promise.all([play(browser, ref, g, opt), play(browser, cand, g, opt)]);
        const d = firstDiff(a, b);
        const clicks = a.steps.filter((s) => s.action.startsWith('click')).length;
        res = { id: g.id, version: g.version, status: d ? 'DIFF' : a.status === 'noload' ? 'noload' : 'same', clicks, steps: a.steps.length - 1, errors: a.errors.length, diff: d, ms: Date.now() - t0 };
        if (d || o.keep) fs.writeFileSync(path.join(runDir, `${g.id}.json`), JSON.stringify({ game: g, diff: d, ref: a, cand: b }));
      } catch (e) {
        res = { id: g.id, version: g.version, status: 'crash', error: String(e).slice(0, 300), ms: Date.now() - t0 };
      }
      results.push(res);
      done++;
      const mark = { same: '.', DIFF: 'X', noload: 'n', crash: '!' }[res.status];
      process.stdout.write(`[${done}/${games.length}] ${mark} ${g.id} (${g.version}) ${res.status}${res.diff ? ' – ' + res.diff.what : ''} ${Math.round(res.ms / 1000)}s\n`);
    }
  }
  await Promise.all(Array.from({ length: jobs }, worker));
  await browser.close();
  const count = (s) => results.filter((r) => r.status === s).length;
  const summary = { ref, cand, opt, tier, total: results.length, same: count('same'), diff: count('DIFF'), noload: count('noload'), crash: count('crash'), clicks: results.reduce((s, r) => s + (r.clicks || 0), 0), results };
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(summary, null, 1));
  console.log(`\nsame ${summary.same}, DIFF ${summary.diff}, noload ${summary.noload}, crash ${summary.crash}; ${summary.clicks} clicks compared\nreport: ${path.relative(ROOT, runDir)}/report.json`);
  process.exitCode = summary.diff || summary.crash ? 1 : 0;
}

const o = args(process.argv.slice(2));
const cmd = o._[0];
const table = { corpus: cmdCorpus, build: cmdBuild, run: cmdRun };
if (!table[cmd]) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 8).join('\n'));
  process.exit(2);
}
await table[cmd](o);
