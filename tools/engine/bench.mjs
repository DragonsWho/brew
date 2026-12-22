#!/usr/bin/env node
// The engine of two source trees plays the same seeded random actions on real games, in Node, without a page; the whole
// state of the game is compared after every action. Much denser than the clicks of difftest, blind to the page.
//
//   node tools/engine/bench.mjs --ref <commit> [--cand <commit|dir with core/>] [--tier quick|all] [--steps 60] [--seed 1] [--jobs 8] [--only <substr>]
//   ... --random 500 [--from 0] [--shrink <regex>]     random games with every mechanic (random-game.mjs) instead of the corpus
//   node tools/engine/bench.mjs --coverage [--tier all | --random 500]     lists the parts of core/store/engine no game has run
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { ROOT, WORK, args, engineFlagNames, firstValueDiff, loadCorpus } from '../difftest/lib.mjs';

const o = args(['run', ...process.argv.slice(2)]);
const dir = path.join(WORK, 'engine');
fs.mkdirSync(dir, { recursive: true });

function coreOf(ref) {
  if (!ref) return path.join(ROOT, 'core');
  if (fs.existsSync(path.join(ref, 'core'))) return path.resolve(ref, 'core');
  const sha = execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', `${ref}^{commit}`], { encoding: 'utf8' }).trim();
  const out = path.join(dir, sha);
  if (!fs.existsSync(out)) {
    fs.mkdirSync(out);
    execFileSync('tar', ['-x', '-C', out], { input: execFileSync('git', ['-C', ROOT, 'archive', sha, 'core'], { maxBuffer: 1 << 28 }) });
  }
  return path.join(out, 'core');
}
const sides = [coreOf(o.ref), coreOf(o.cand)];
// --random 500: that many games of random-game.mjs instead of the corpus, from number --from on.
const games = o.random
  ? Array.from({ length: Number(o.random) }, (_, i) => ({ id: `random ${Number(o.from || 0) + i}`, random: Number(o.from || 0) + i }))
  : loadCorpus({ ...o, tier: o.tier || 'quick' }).games;
const jobs = Math.min(Number(o.jobs || 8), games.length);
const run = fs.mkdtempSync(path.join(dir, 'run-'));

const STALL = o.shrink ? 120_000 : o.random ? 6_000 : 60_000; // far longer than a game takes

function play(side, part, list, dump, cov) {
  const out = path.join(run, `${side}-${part}`), core = sides[side];
  // loadActivated lived in select.ts before it got its own module.
  const entry = `$core/store/engine/${fs.existsSync(path.join(core, 'store/engine/load-build.ts')) ? 'load-build' : 'select'}.ts`.replace('$core', core);
  const job = { games: list, steps: Number(o.steps || 60), seed: Number(o.seed || 1), flags: [...engineFlagNames()], out, dump, cov, entry, shrink: o.shrink, alone: String(part).startsWith('alone') };
  return new Promise((resolve, reject) => {
    const p = spawn('npx', ['vitest', 'run', '--config', 'tools/engine/vitest.config.mts'], {
      cwd: ROOT, env: { ...process.env, ENGINE_CORE: core, ENGINE_JOB: JSON.stringify(job), ENGINE_CACHE: path.join(run, 'cache') }, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    });
    // Some projects send the engine into an endless loop: the game is marked and the rest goes on in a new process.
    let log = '', done = -1, since = Date.now(), hung = false;
    const watch = setInterval(() => {
      const n = fs.existsSync(out) ? read(out).length : 0;
      if (n !== done) { done = n; since = Date.now(); }
      if (Date.now() - since < STALL) return;
      hung = true;
      clearInterval(watch);
      process.kill(-p.pid, 'SIGKILL');
    }, 1000);
    p.stdout.on('data', (d) => (log += d)); p.stderr.on('data', (d) => (log += d));
    p.on('exit', async (code) => {
      clearInterval(watch);
      if (!hung && code === 0) return resolve([out]);
      // A process that dies (seen twice, no message) starts again at the game it was on; if it dies there again, that is a result.
      const n = fs.existsSync(out) ? read(out).length : 0;
      const again = !hung && String(part).endsWith('r') && n === 0;
      if (!hung && (!list[n] || cov)) return reject(new Error(log.slice(-1500)));
      if (!hung) console.log(`  process ${side}-${part} died at ${list[n].id}: ${log.trim().slice(-300) || 'no output'}`);
      if (hung || again) fs.appendFileSync(out, JSON.stringify({ id: list[n].id, trace: [hung ? 'HANG' : 'DIED'] }) + '\n');
      const rest = list.slice(hung || again ? n + 1 : n);
      try { resolve([out, ...(rest.length ? await play(side, `${part}${hung ? '+' : 'r'}`, rest, dump, cov) : [])]); } catch (e) { reject(e); }
    });
  });
}
const read = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

const parts = Array.from({ length: jobs }, (_, i) => games.filter((_, k) => k % jobs === i));

if (o.shrink) {
  // --shrink <regex on the trace, e.g. LOOP>: the smallest version of a random game that still has the trouble.
  const drop = new Set(['title', 'isActive', 'multipleUseVariable', 'idx', 'currentChoices', 'isSelectable', 'parentId', 'beforeText', 'type']);
  for (const g of (await Promise.all(parts.map((list, i) => play(1, i, list)))).flat().flatMap(read)) {
    console.log(`${g.id}: ${g.trace.at(-1) ?? 'no such trouble'}`);
    for (const r of g.project?.rows ?? []) {
      console.log(`  ${r.id}${r.allowedChoices ? `, ${r.allowedChoices} allowed` : ''}${r.requireds?.length ? ` needs ${JSON.stringify(r.requireds)}` : ''}`);
      for (const c of r.objects.flatMap((c) => [c, ...c.addons])) console.log(`    ${JSON.stringify(c, (k, v) => (drop.has(k) && c[k] === v ? undefined : k === 'addons' || (Array.isArray(v) && !v.length) || v === false || v === '' ? undefined : v))}`);
    }
  }
  fs.rmSync(run, { recursive: true, force: true });
  process.exit(0);
}
if (o.coverage) {
  // A character is covered when the innermost range around it has run in some job.
  const total = {};
  for (const out of (await Promise.all(parts.map((list, i) => play(1, i, list, undefined, true)))).flat()) {
    if (!fs.existsSync(`${out}.cov`)) continue; // hung
    for (const [file, { source, ranges }] of Object.entries(JSON.parse(fs.readFileSync(`${out}.cov`, 'utf8')))) {
      const hit = new Uint8Array(source.length);
      for (const [a, b, n] of ranges.sort((x, y) => x[0] - y[0] || y[1] - x[1])) hit.fill(n ? 1 : 0, a, b);
      const t = (total[file] ??= { source, hit });
      hit.forEach((h, i) => { if (h) t.hit[i] = 1; });
    }
  }
  for (const [file, { source, hit }] of Object.entries(total)) {
    const lines = source.split('\n');
    let at = 0, missed = 0;
    const out = lines.map((l) => { const code = l.trim().length > 1 && !/^\s*(\/[/*]|\*)|__vite_ssr_export|^const __vite/.test(l), miss = code && !hit[at + l.length - l.trimStart().length]; at += l.length + 1; missed += miss; return miss ? `- ${l}` : `  ${l}`; });
    fs.writeFileSync(path.join(dir, `coverage-${file}.txt`), out.join('\n'));
    console.log(`${file}: ${missed} of ${lines.length} lines not run – .difftest/engine/coverage-${file}.txt`);
  }
  fs.rmSync(run, { recursive: true, force: true });
  process.exit(0);
}
const files = await Promise.all([0, 1].flatMap((side) => parts.map((list, i) => play(side, i, list))));
const [ref, cand] = [0, 1].map((side) => new Map(files.slice(side * jobs, (side + 1) * jobs).flat().flatMap(read).map((t) => [t.id, t.trace])));
const firstDiff = (a, b) => a.findIndex((s, k) => s !== b[k]);
let bad = 0, steps = 0, odd = 0, hung = 0, alone = 0;
for (const g of games) {
  let a = ref.get(g.id), b = cand.get(g.id);
  steps += a.length;
  odd += a.filter((s) => /ERROR|LOST|UNFINISHED|CRASH/.test(s)).length;
  if ([...a, ...b].some((s) => /HANG|LOOP/.test(s))) { hung++; if (!o.random) console.log(`endless: ${g.id}: ${[a, b].map((t) => t.find((s) => /HANG|LOOP/.test(s)) ?? 'ends').join(' | ')}`); continue; }
  if (firstDiff(a, b) < 0) continue;
  if (bad >= 12) { console.log('… 12 games differ, stopped here'); break; }
  // Games before it in the same process leave things behind when they break off: only a game played alone counts.
  [[a], [b]] = (await Promise.all([0, 1].map((side) => play(side, `alone${++alone}`, [g])))).map(([f]) => read(f).map((t) => t.trace));
  const i = firstDiff(a, b);
  if (i < 0) continue;
  bad++;
  if (bad > 5) continue;
  console.log(`X ${g.id}, action ${i}: ${a[i]} | ${b[i]}`);
  const [[x], [y]] = await Promise.all([0, 1].map((side) => play(side, `dump${bad}`, [g], i)));
  if (fs.existsSync(`${x}.state`) && fs.existsSync(`${y}.state`)) {
    const d = firstValueDiff(...[x, y].map((f) => JSON.parse(fs.readFileSync(`${f}.state`, 'utf8'))));
    console.log(`  ${JSON.stringify(d)}`);
  }
}
for (const f of fs.readdirSync(run).filter((f) => f.startsWith('0') && f.endsWith('.errors')).slice(0, 2)) if (o.errors) console.log(fs.readFileSync(path.join(run, f), 'utf8').slice(0, 900));
if (o.errors) for (const [id, t] of ref) for (const s of t.filter((s) => /ERROR|LOST|UNFINISHED|CRASH|HANG|LOOP/.test(s)).slice(0, 2)) console.log(`  ${id}: ${s}`);
fs.rmSync(run, { recursive: true, force: true });
console.log(`same ${games.length - bad - hung}, DIFF ${bad}, endless loop ${hung}; ${steps} actions, ${odd} with an error in the reference`);
process.exit(bad ? 1 : 0);
