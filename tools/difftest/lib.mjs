// Shared by difftest.mjs (play games) and creator.mjs (creator UI): paths, builds, pages.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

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
export async function openPage(browser, buildDir, projectBytes, seed, seedRandom) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
  const errors = [];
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
  await page.addInitScript(seedRandom, seed);
  return { ctx, page, errors };
}

// Polls fn in the page until its JSON result is the same 3 times in a row (or maxMs passes).
export async function settle(page, fn, arg, maxMs = 6000) {
  let last = '';
  let same = 0;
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
