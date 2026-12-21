#!/usr/bin/env node
// Compatibility probe (docs/compat.md, plan 4.4d): does a game still play the same on ITS OWN viewer
// after our editor opened and saved it?
//
//   node roundtrip.mjs --editor <editor dist> [--only <substr>] [--steps 25] [--jobs 3] [--seed 1]
//
// Games: corpus games that ship an upstream viewer next to project.json (exact match in
// .difftest/engine-print.json, from tools/fieldver/engine_print.py). Per game:
//   1. our editor loads project.json (Save/Load → file input) and saves it ("Save to Disk");
//   2. the game's own folder is served as the build; seeded random play with
//        A = the original project.json,
//        B = the saved one as our editor writes it today (stamp 2.11.4),
//        K = the saved one with the original stamp kept (what a compatibility save would write);
//      every request ending in project.json gets the json under test (pipeline-rewritten paths too).
//   3. A vs B and A vs K compared step by step (same comparison as difftest.mjs).
// Report: .difftest/roundtrip/<time>/report.json, one <game>.json per difference.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import { saveThroughEditor } from './editor-save.mjs';
import { ROOT, WORK, BASE, CHROME, CHROME_ARGS, args, openPage, play, firstDiff } from './lib.mjs';

async function main() {
  const o = args(process.argv.slice(2));
  const editorDir = path.resolve(o.editor || path.join(ROOT, 'ICCPlus/dist'));
  const detail = JSON.parse(fs.readFileSync(path.join(WORK, 'engine-print.json'), 'utf8'));
  let games = detail.filter((g) => g.status === 'exact' || g.status === 'exact_rewritten')
    .map((g) => ({ id: path.relative(path.join(ROOT, '..'), path.dirname(g.project)).replace(/[\\/]/g, '__'),
      path: g.project, dir: path.dirname(g.project), stamp: g.stamp, engine: g.embedded_version }));
  // a project.json copy without the viewer next to it (e.g. js/project.json) cannot run on its own engine
  games = games.filter((g) => fs.existsSync(path.join(g.dir, 'index.html')));
  if (o.only) games = games.filter((g) => o.only.split('|').some((s) => g.id.includes(s)));
  const opt = { app: 'viewer', steps: Number(o.steps || 25), seed: Number(o.seed || 1), loadTimeout: 45000, anyProjectPath: true, ready: P.loadedAny };
  const runDir = path.join(WORK, 'roundtrip', new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });
  console.log(`roundtrip: ${games.length} games on their own viewers, editor ${editorDir}`);
  const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
  const results = [];
  let next = 0;
  async function worker() {
    while (next < games.length) {
      const g = games[next++];
      const r = { id: g.id, engine: g.engine, stamp: g.stamp };
      try {
        const orig = fs.readFileSync(g.path);
        const saved = await saveThroughEditor(browser, editorDir, orig);
        const kept = JSON.stringify({ ...JSON.parse(saved), version: JSON.parse(orig).version });
        const A = await play(browser, g.dir, { ...g, bytes: orig }, opt);
        const B = await play(browser, g.dir, { ...g, bytes: Buffer.from(saved) }, opt);
        const K = await play(browser, g.dir, { ...g, bytes: Buffer.from(kept) }, opt);
        r.today = firstDiff(A, B);
        r.kept = firstDiff(A, K);
        r.status = A.status === 'noload' ? 'noload' : r.today || r.kept ? 'DIFF' : 'same';
        if (r.today || r.kept) fs.writeFileSync(path.join(runDir, `${g.id}.json`), JSON.stringify({ game: g, r, A, B, K }));
      } catch (e) {
        r.status = 'crash'; r.error = String(e).slice(0, 300);
      }
      results.push(r);
      console.log(`[${results.length}/${games.length}] ${r.status.padEnd(6)} ${g.engine.padEnd(8)} ${g.id}` +
        (r.today ? `  today: ${r.today.what}` : '') + (r.kept ? `  kept: ${r.kept.what}` : ''));
    }
  }
  await Promise.all(Array.from({ length: Number(o.jobs || 3) }, worker));
  await browser.close();
  const count = (f) => results.filter(f).length;
  const summary = { editorDir, opt, total: results.length, same: count((r) => r.status === 'same'),
    diffToday: count((r) => r.today), diffKept: count((r) => r.kept), noload: count((r) => r.status === 'noload'),
    crash: count((r) => r.status === 'crash'), results };
  fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(summary, null, 1));
  console.log(`\nsame ${summary.same}; differs as saved today ${summary.diffToday}, with stamp kept ${summary.diffKept}; noload ${summary.noload}, crash ${summary.crash}\nreport: ${path.relative(ROOT, runDir)}/report.json`);
}

await main();
