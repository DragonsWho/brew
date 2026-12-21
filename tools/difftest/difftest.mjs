#!/usr/bin/env node
// Differential test for the cafeicc refactor. See README.md in this folder.
//
//   node difftest.mjs corpus --from <dir> [--from <dir>] [--max-mb 5]
//   node difftest.mjs build <git-ref> [--name <name>]
//   node difftest.mjs run --ref <build> --cand <build|dir> [--app viewer|editor] [--tier quick|all] [--steps 25] [--jobs 6] [--seed 1] [--only <substr>] [--guided] [--keep] [--corpus old]
//   node difftest.mjs corpus-old --from <dir> [--max-mb 15]   (old formats: no version / not 2.x)
//
// A <build> is a name under .difftest/builds/ (holding viewer/ and editor/) or a path to a built dist/ of the chosen app.
// --app viewer (default): the standalone viewer fetches project.json. --app editor: the editor's "Open CYOA Viewer" loads it from a file.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, resolveBuild, loadCorpus, openPage, play, firstDiff, projectFlags, loadFlagCounts } from './lib.mjs';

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

const TINY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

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
    const root = dirs.map((d) => path.resolve(d)).find((d) => f.startsWith(d + path.sep));
    const id = path.relative(root, path.dirname(f)).replace(/[\/]/g, '__') || path.basename(path.dirname(f));
    let file = f, size = fs.statSync(f).size;
    if (size > maxBytes) {
      // Big projects are big because of embedded images, which the tests never compare: keep a copy without them.
      if (size > 200e6) continue;
      let text;
      try { text = JSON.stringify(JSON.parse(fs.readFileSync(f, 'utf8'), (k, x) => (typeof x === 'string' && x.length > 2000 && x.startsWith('data:') ? TINY_IMAGE : x))); } catch { continue; }
      size = Buffer.byteLength(text);
      if (size > maxBytes) continue;
      file = path.join(WORK, 'stripped', id, 'project.json');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    }
    games.push({ id, path: file, version: v, size });
  }
  // One entry per game: copies (optimized/, re-downloads) have the same row + choice ids; the newest version wins.
  const byKey = new Map();
  for (const g of games) {
    let project;
    try { project = JSON.parse(fs.readFileSync(g.path, 'utf8')); } catch { continue; }
    const key = createHash('sha1').update(JSON.stringify((project.rows || []).map((r) => [r.id, (r.objects || []).map((c) => c.id)]))).digest('hex');
    g.flags = [...new Set(Object.values(projectFlags(project)).flat())];
    const old = byKey.get(key);
    const newer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;
    const isCopy = (x) => /optimized$/.test(x.id);
    if (!old || newer(g.version, old.version) || (g.version === old.version && isCopy(old) && !isCopy(g))) byKey.set(key, g);
  }
  const uniq = [...byKey.values()].sort((a, b) => a.id.localeCompare(b.id));
  const counts = {};
  for (const g of uniq) for (const f of g.flags) counts[f] = (counts[f] || 0) + 1;
  // Quick tier: the median game of every minor version, then greedily the games that add the rarest
  // engine functions until each one is covered twice.
  const byMinor = {};
  for (const g of uniq) (byMinor[g.version.split('.').slice(0, 2).join('.')] ||= []).push(g);
  const quick = new Set();
  const need = Object.fromEntries(Object.entries(counts).map(([f, n]) => [f, Math.min(2, n)]));
  const take = (g) => { quick.add(g.id); for (const f of g.flags) need[f]--; };
  for (const list of Object.values(byMinor)) take([...list].sort((a, b) => a.size - b.size)[Math.floor(list.length / 2)]);
  while (quick.size < 28) {
    const score = (g) => g.flags.reduce((s, f) => s + (need[f] > 0 ? 1 / counts[f] : 0), 0);
    const best = uniq.filter((g) => !quick.has(g.id)).sort((a, b) => score(b) - score(a))[0];
    if (!best || score(best) === 0) break;
    take(best);
  }
  for (const g of uniq) g.quick = quick.has(g.id);
  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(path.join(WORK, 'corpus.json'), JSON.stringify(uniq, null, 1));
  fs.writeFileSync(path.join(WORK, 'corpus-flags.json'), JSON.stringify(counts, null, 1));
  console.log(`corpus: ${uniq.length} different games of ${games.length} files (ICC+ 2.x, <= ${maxBytes / 1e6} MB), quick tier ${quick.size}, ${Object.keys(counts).length} engine functions in use (${Object.keys(need).filter((f) => need[f] > 0).length} not covered twice) -> .difftest/corpus.json`);
}

// Old formats (testing.md 3d): version missing or not 2.x. Version is also looked for at the file end.
function readVersionDeep(file) {
  const v = readVersion(file);
  if (v) return v;
  const size = fs.statSync(file).size;
  const n = Math.min(size, 4000);
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(n);
  fs.readSync(fd, buf, 0, n, size - n);
  fs.closeSync(fd);
  const m = buf.toString('utf8').match(/"(?:version|appVersion)"\s*:\s*"([^"]+)"/);
  return m ? m[1] : null;
}

function cmdCorpusOld(o) {
  const dirs = [].concat(o.from || []);
  if (!dirs.length) throw new Error('corpus-old: --from <dir> required');
  const maxBytes = Number(o['max-mb'] || 15) * 1e6;
  const files = [];
  for (const d of dirs) walk(path.resolve(d), 6, files);
  const all = new Set(files);
  const seen = new Set();
  const games = [];
  const skipped = { v2: 0, optimized: 0, dup: 0, big: 0 };
  for (const f of files.sort()) {
    // optimized/ copy of a game whose original is present
    if (path.basename(path.dirname(f)) === 'optimized' && all.has(path.join(path.dirname(path.dirname(f)), 'project.json'))) { skipped.optimized++; continue; }
    const v = readVersionDeep(f);
    if (v && v.startsWith('2.')) { skipped.v2++; continue; }
    const size = fs.statSync(f).size;
    if (size > maxBytes) { skipped.big++; continue; }
    const bytes = fs.readFileSync(f);
    const h = createHash('sha1').update(bytes).digest('hex');
    if (seen.has(h)) { skipped.dup++; continue; }
    seen.add(h);
    // no version: ICC+ 1.x keys (bgm*, comp*, checkDelete*, autoSave*) -> '1.x', else original ICC -> 'none'
    let family = !v ? 'none' : v.startsWith('1.') ? '1.x' : 'other';
    if (!v) {
      try {
        const keys = Object.keys(JSON.parse(bytes.toString('utf8')));
        if (keys.some((k) => /^(bgm|comp|checkDelete|autoSave)/.test(k))) family = '1.x';
      } catch { family = 'badjson'; }
    }
    games.push({ id: path.relative(path.resolve(dirs[0]), path.dirname(f)).replace(/[\/]/g, '__') || path.basename(path.dirname(f)), path: f, version: v || '', family, size });
  }
  games.sort((a, b) => a.id.localeCompare(b.id));
  // quick tier: per family, sizes spread over deciles (~20 in all)
  const byFam = {};
  for (const g of games) (byFam[g.family] ||= []).push(g);
  const quick = new Set();
  const per = { none: 9, '1.x': 9, other: 3, badjson: 2 };
  for (const [fam, list] of Object.entries(byFam)) {
    const s = [...list].sort((a, b) => a.size - b.size);
    const k = Math.min(s.length, per[fam] || 4);
    for (let i = 0; i < k; i++) quick.add(s[Math.floor(((i + 0.5) / k) * s.length)].id);
  }
  for (const g of games) g.quick = quick.has(g.id);
  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(path.join(WORK, 'corpus-old.json'), JSON.stringify(games, null, 1));
  const fams = Object.entries(byFam).map(([k, v]) => `${k} ${v.length}`).join(', ');
  console.log(`corpus-old: ${games.length} games (${fams}; skipped 2.x ${skipped.v2}, optimized ${skipped.optimized}, dup ${skipped.dup}, > ${maxBytes / 1e6} MB ${skipped.big}), quick tier ${quick.size} -> .difftest/corpus-old.json`);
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

// ---------- run ----------

// Plays one game in one build. Returns the trace: one snapshot per step.

async function cmdRun(o) {
  const app = o.app || 'viewer';
  if (!['viewer', 'editor'].includes(app)) throw new Error('--app viewer|editor');
  const ref = resolveBuild(o.ref, app);
  const cand = resolveBuild(o.cand, app);
  const { games, tier } = loadCorpus(o);
  const opt = { app, steps: Number(o.steps || 25), seed: Number(o.seed || 1), loadTimeout: Number(o['load-timeout'] || 45000), guided: !!o.guided, flagCounts: loadFlagCounts() };
  const jobs = Number(o.jobs || 4);
  const runDir = path.join(WORK, 'runs', new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });
  console.log(`run [${app}${o.corpus ? ' corpus ' + o.corpus : ''}]: ${games.length} games, ${opt.steps} ${opt.guided ? 'guided' : 'random'} steps, seed ${opt.seed}, ${jobs} jobs\n  ref  ${ref}\n  cand ${cand}`);
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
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
        res = { id: g.id, version: g.version, family: g.family, status: d ? 'DIFF' : a.status === 'noload' ? 'noload' : 'same', clicks, steps: a.steps.length - 1, errors: a.errors.length, diff: d, ms: Date.now() - t0 };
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
const table = { corpus: cmdCorpus, 'corpus-old': cmdCorpusOld, build: cmdBuild, run: cmdRun };
if (!table[cmd]) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 9).join('\n'));
  process.exit(2);
}
await table[cmd](o);
