// Shared by difftest.mjs (play games) and creator.mjs (creator UI): paths, builds, pages.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as P from './page.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
// .difftest/ is shared by all worktrees: it lives next to the main worktree (git common dir).
const MAIN_ROOT = (() => {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
    return path.dirname(common);
  } catch { return ROOT; }
})();
export const WORK = process.env.DIFFTEST_WORK || path.join(MAIN_ROOT, '.difftest');
export const BASE = 'http://icc.test/';
export const CHROME = process.env.DIFFTEST_CHROME || '/data/codex-cache/ms-playwright/chromium-1208/chrome-linux64/chrome';
export const CHROME_ARGS = ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=user-gesture-required'];

export const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

export function args(argv) {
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

// A build is a name under .difftest/builds/ (holding viewer/ and editor/) or a path to a dist/.
export function resolveBuild(b, app) {
  if (!b) throw new Error('run: --ref and --cand required');
  const named = path.join(WORK, 'builds', b, app);
  if (fs.existsSync(path.join(named, 'index.html'))) return named;
  const p = path.resolve(b);
  if (fs.existsSync(path.join(p, 'index.html'))) return p;
  throw new Error(`no ${app} build at ${b}`);
}

// Corpus games of a tier, optionally filtered by id substring.
export function loadCorpus(o) {
  const old = o.corpus === 'old';
  if (o.corpus && !old) throw new Error('--corpus old (or none for the 2.x corpus)');
  const corpusFile = path.join(WORK, old ? 'corpus-old.json' : 'corpus.json');
  if (!fs.existsSync(corpusFile)) throw new Error(`no corpus: run \`difftest.mjs ${old ? 'corpus-old' : 'corpus'} --from <dir>\` first`);
  let games = JSON.parse(fs.readFileSync(corpusFile, 'utf8'));
  const tier = o.tier || 'quick';
  if (tier === 'quick') games = games.filter((g) => g.quick);
  // --only: substring of the game id; several alternatives separated by '|'
  if (o.only) games = games.filter((g) => o.only.split('|').some((s) => g.id.includes(s)));
  return { games, tier };
}

// New browser context serving buildDir at BASE; project.json is served from projectBytes.
// All other network is blocked. Page errors go to the returned `errors` array.
// opts.anyProjectPath: serve projectBytes for every path ending in project.json (games run on their own
// viewer, where pipeline rewrites can ask for js/project.json).
export async function openPage(browser, buildDir, projectBytes, seed, seedRandom, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
  const errors = [];
  await ctx.route('**/*', async (route) => {
    const url = route.request().url();
    if (!url.startsWith(BASE)) return route.abort();
    const rel = decodeURIComponent(new URL(url).pathname.slice(1)) || 'index.html';
    if (rel === 'project.json' || (opts.anyProjectPath && /(^|\/)project\.json$/.test(rel))) return route.fulfill({ status: 200, contentType: 'application/json', body: projectBytes });
    const file = path.join(buildDir, rel);
    if (!file.startsWith(buildDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: MIME[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
  await page.addInitScript(seedRandom, seed);
  return { ctx, page, errors };
}

// Polls fn in the page until its JSON result is the same 3 times in a row (or maxMs passes).
export async function settle(page, fn, arg, maxMs = 6000) {
  let last = '';
  let same = 0;
  // The editor makes the forms of a big row while the page is idle: on a busy machine that takes longer than maxMs.
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-forms-coming'), null, { timeout: 180000 });
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = JSON.stringify(await page.evaluate(fn, arg));
    if (s === last) { if (++same >= 3) return JSON.parse(s); } else { same = 0; last = s; }
    await page.waitForTimeout(150);
  }
  return JSON.parse(last);
}

export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// First difference of two JSON-able values, as a short path + both sides.
export function firstValueDiff(a, b, p = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const d = firstValueDiff(a[i], b[i], `${p}[${i}]`);
      if (d) return d;
    }
  } else if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstValueDiff(a[k], b[k], `${p}.${k}`);
      if (d) return d;
    }
  }
  return { path: p || '.', ref: JSON.stringify(a)?.slice(0, 200), cand: JSON.stringify(b)?.slice(0, 200) };
}

// ---------- guided clicks ----------
// Purely random clicks rarely reach rare mechanics (2026-12-22: 7 % of discount.ts executed). Guided play prefers
// choices whose engine functions (boolean fields read by core/store/engine) are rare in the corpus and not used yet.

let engineFlags = null;
export function engineFlagNames() {
  if (engineFlags) return engineFlags;
  const dir = path.join(ROOT, 'core/store/engine');
  const src = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const used = new Set(src.match(/\w+/g));
  const types = fs.readFileSync(path.join(ROOT, 'core/store/types.ts'), 'utf8');
  const fields = /export type ChoiceFunc = \{([\s\S]*?)\n\}/.exec(types)[1];
  const names = new Set([...fields.matchAll(/^\s*(\w+)\??: boolean/gm)].map((m) => m[1]).filter((k) => used.has(k)));
  for (const k of ['isActive', 'isSelectableMultiple', 'forcedActivated', 'isImageUpload']) names.delete(k);
  return (engineFlags = names);
}

// { choice or addon id: [engine functions switched on] } of a parsed project.
export function projectFlags(project) {
  const names = engineFlagNames(), out = {};
  const add = (o) => {
    const f = Object.keys(o).filter((k) => o[k] === true && names.has(k));
    if (f.length && o.id) out[o.id] = f;
  };
  for (const r of project.rows || []) for (const c of r.objects || []) {
    add(c);
    for (const a of c.addons || []) if (a.isSelectable) add(a);
  }
  return out;
}

// Picks the next click: every 5th step undo the last guided click, every 3rd a random one, else the rarest function.
function guidedPick(list, i, rnd, st) {
  if (i % 5 === 4 && st.last) {
    const k = list.findIndex((e) => e.id === st.last);
    if (k >= 0) { st.last = null; return k; }
  }
  const w = list.map((e) => (e.inert ? 0 : (st.flags[e.id] || []).reduce((s, f) => s + 1 / (st.counts[f] || 1) / (1 + (st.used[f] || 0)) ** 2, 0)));
  const max = Math.max(...w);
  if (i % 3 === 2 || !(max > 0)) return Math.floor(rnd() * list.length);
  const k = w.indexOf(max);
  st.last = list[k].id;
  for (const f of st.flags[st.last]) st.used[f] = (st.used[f] || 0) + 1;
  return k;
}

export function loadFlagCounts() {
  const f = path.join(WORK, 'corpus-flags.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
}

// ---------- one seeded play + trace comparison (difftest.mjs run, roundtrip.mjs) ----------

export async function play(browser, buildDir, game, o) {
  const projectBytes = game.bytes || fs.readFileSync(game.path);
  let { ctx, page, errors } = await openPage(browser, buildDir, projectBytes, o.seed, P.seedRandom, { anyProjectPath: o.anyProjectPath });
  const trace = { steps: [], errors, status: 'ok' };
  try {
    if (o.enter) page = await o.enter(page, game); // another way in; returns the page or frame that shows the game
    else await page.goto(BASE + (o.app === 'editor' ? 'index.html?classic' : 'index.html'), { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (o.app === 'editor') {
      await page.getByRole('button', { name: /open cyoa viewer/i }).click({ timeout: 30000 });
      await page.locator('input[type=file][accept*=".json"]').first().setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: projectBytes });
      await page.waitForFunction(P.loadedEditor, null, { timeout: o.loadTimeout, polling: 200 });
    } else {
      await page.waitForFunction(o.ready || P.loaded, null, { timeout: o.loadTimeout, polling: 200 });
    }
  } catch (e) {
    trace.status = 'noload';
    trace.why = String(e).slice(0, 300);
    await ctx.close();
    return trace;
  }
  const rnd = prng(hashStr(game.id) ^ o.seed);
  let snap = await settle(page, P.snapshot);
  trace.steps.push({ action: 'load', snap });
  const guide = o.guided ? { flags: projectFlags(JSON.parse(projectBytes.toString('utf8'))), counts: o.flagCounts || {}, used: {}, last: null } : null;
  for (let i = 0; i < o.steps; i++) {
    let action;
    if (snap.dialogs.length) {
      action = 'dialog:' + (await page.evaluate(P.closeDialog));
    } else {
      const list = guide && (await page.evaluate(P.clickableList));
      const n = list ? list.length : await page.evaluate(P.clickables);
      if (!n) { action = 'stuck'; trace.steps.push({ action, snap }); break; }
      const k = list ? guidedPick(list, i, rnd, guide) : Math.floor(rnd() * n);
      // What the page drew before (ids, animations) depends on its speed: a random activation starts afresh.
      await page.evaluate(P.seedRandom, o.seed + i);
      await page.evaluate(P.clickables, k);
      action = `click ${k}/${n}`;
    }
    snap = await settle(page, P.snapshot);
    trace.steps.push({ action, snap });
  }
  await ctx.close();
  return trace;
}

export function firstDiff(a, b) {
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

// ---------- running a suite over games (difftest.mjs, extras.mjs, creator.mjs) ----------

// one(game) -> { res: {status: 'same'|'DIFF'|'noload', diff, ...}, dump } ; prints a line per game, writes `dump`
// next to the report for a DIFF. A DIFF is repeated alone when the machine is quiet: suites run in parallel and a
// late animation is not a difference. Only a game that differs again stays DIFF; the others count as `flaky`.
export async function runSuite({ games, jobs, runDir, one, line = () => '', keep = false }) {
  const results = [];
  let next = 0;
  const attempt = async (g) => {
    const t0 = Date.now();
    let res;
    try {
      const r = await one(g);
      res = { id: g.id, version: g.version, ...r.res };
      if (res.status === 'DIFF' || r.keep || keep) fs.writeFileSync(path.join(runDir, `${g.id}.json`), JSON.stringify({ game: g, diff: res.diff, ...r.dump }));
    } catch (e) {
      res = { id: g.id, version: g.version, status: 'crash', error: String(e).slice(0, 300) };
    }
    return { ...res, ms: Date.now() - t0 };
  };
  const print = (n, res, note = '') => {
    const mark = { same: '.', DIFF: 'X', noload: 'n', crash: '!' }[res.status];
    console.log(`[${n}/${games.length}] ${mark} ${res.id} (${res.version}) ${res.status}${note}${line(res)}${res.diff ? ` – ${res.diff.step ?? ''}: ${res.diff.what}` : ''}${res.error ? ' ' + res.error : ''} ${Math.round(res.ms / 1000)}s`);
  };
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (next < games.length) {
      const res = await attempt(games[next++]);
      results.push(res);
      print(results.length, res);
    }
  }));
  const bad = results.filter((r) => r.status === 'DIFF' || r.status === 'crash');
  for (const r of bad.length <= 6 ? bad : []) {
    const again = await attempt(games.find((g) => g.id === r.id));
    print('retry', again);
    if (again.status === 'same') results[results.indexOf(r)] = { ...again, flaky: r.diff || r.error };
  }
  const count = (s) => results.filter((r) => r.status === s).length;
  const flaky = results.filter((r) => r.flaky).length;
  return { total: results.length, same: count('same'), diff: count('DIFF'), noload: count('noload'), crash: count('crash'), flaky, results };
}

// Report file + the summary line verify.sh reads; exit code 1 on DIFF / crash.
export function finishSuite(runDir, meta, r, extra) {
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify({ ...meta, ...r }, null, 1));
  console.log(`\nsame ${r.same}, DIFF ${r.diff}, noload ${r.noload}, crash ${r.crash}, flaky ${r.flaky}; ${extra}\nreport: ${path.relative(ROOT, runDir)}/report.json`);
  process.exitCode = r.diff || r.crash ? 1 : 0;
}
