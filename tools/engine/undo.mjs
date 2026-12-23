#!/usr/bin/env node
// Undo while a game is played, on every real game of .difftest/logic: node tools/engine/undo.mjs [--jobs 4] [--clicks 25] [--only <substr>] [--out <file>] [--tree <dir>]
// Counts per kind of edit the games whose state is another one after undo, redo, undo. See undo.ts.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, WORK, args } from '../difftest/lib.mjs';

const o = args(['run', ...process.argv.slice(2)]);
const from = path.join(WORK, 'logic'), dir = path.join(WORK, 'engine');
fs.mkdirSync(dir, { recursive: true });
const run = fs.mkdtempSync(path.join(dir, 'undo-'));
const files = fs.readdirSync(from).filter((f) => f.endsWith('.json.gz') && (!o.only || o.only.split(',').some((x) => f.includes(x)))).map((f) => path.join(from, f));
const tree = o.tree ? path.resolve(o.tree) : ROOT; // another copy of core/ and ICCPlus/src/, to compare with
const jobs = Math.min(Number(o.jobs || 4), files.length);
const read = (out) => fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

/** A game that hangs or takes its process along is noted, the rest goes on in a new one. */
async function share(list, part) {
  const out = path.join(run, String(part));
  while (list.length) {
    const p = spawn('npx', ['vitest', 'run', '--config', 'tools/engine/vitest.config.mts'], {
      cwd: ROOT, stdio: 'ignore', detached: true,
      env: { ...process.env, ENGINE_TEST: 'undo.ts', ENGINE_CORE: path.join(tree, 'core'), ENGINE_LIB: path.join(tree, 'ICCPlus/src/lib'), ENGINE_CACHE: path.join(run, 'cache'), UNDO_JOB: JSON.stringify({ files: list, out, clicks: Number(o.clicks || 25) }) },
    });
    const before = read(out).length;
    let n = before, since = Date.now(), isHung = false;
    const watch = setInterval(() => {
      const m = read(out).length;
      if (m !== n) { n = m; since = Date.now(); }
      if (Date.now() - since > 120_000 && !isHung) { isHung = true; process.kill(-p.pid, 'SIGKILL'); }
    }, 1000);
    await new Promise((r) => p.on('exit', r));
    clearInterval(watch);
    list = list.slice(read(out).length - before);
    if (list.length && (isHung || read(out).length === before)) { fs.appendFileSync(out, JSON.stringify({ file: list[0], crash: 'hang' }) + '\n'); list = list.slice(1); }
  }
  return read(out);
}
const all = (await Promise.all(Array.from({ length: jobs }, (_, i) => share(files.filter((_, k) => k % jobs === i), i)))).flat();
fs.rmSync(run, { recursive: true, force: true });
if (o.out) fs.writeFileSync(o.out, JSON.stringify(all, null, 1));
const count = {};
for (const { file, taken, error, foreign, elsewhere, ...rest } of all) for (const name of Object.keys(rest)) (count[name] ??= []).push(path.basename(file, '.json.gz'));
const played = all.filter((x) => x.taken).length;
for (const [name, list] of Object.entries(count)) console.log(`${name}: ${list.length} (${list.slice(0, 6).join(', ')}${list.length > 6 ? ', …' : ''})`);
const bad = new Set(all.filter(({ file, taken, error, crash, foreign, elsewhere, ...rest }) => Object.keys(rest).length).map((x) => x.file)).size;
console.log(`${all.length} games, ${played} with cards taken, ${bad} not the same, ${all.filter((x) => x.foreign).length} files of other programs, ${all.filter((x) => x.elsewhere).length} where the price led to another play`);
process.exit(bad ? 1 : 0);
