#!/usr/bin/env node
// Speed of the viewer on the biggest games: node tools/difftest/perf.mjs --build <dist> [--build <dist> …] [--games 6] [--only <substr>] [--runs 3] [--clicks 20] [--profile]
// load = navigation until the game is on the page and two frames later; click = until the frame after the click is painted (median / worst).
// Run it on an idle machine. --profile prints the functions with the most time of their own.
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import * as P from './page.mjs';
import { BASE, CHROME, CHROME_ARGS, args, loadCorpus, openPage, prng, resolveBuild } from './lib.mjs';

const o = args(process.argv.slice(2));
const builds = [].concat(o.build ?? []).map((b) => [b, resolveBuild(b, 'viewer')]);
const count = (g) => JSON.parse(fs.readFileSync(g.path, 'utf8')).rows.reduce((n, r) => n + (r.objects?.length ?? 0), 0);
const games = loadCorpus({ tier: 'all', only: o.only }).games.map((g) => ({ ...g, choices: count(g) })).sort((a, b) => b.choices - a.choices).slice(0, Number(o.games ?? 6));
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;
const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const browser = await chromium.launch({ executablePath: CHROME, args: CHROME_ARGS });
async function measure(dir, game) {
  const { ctx, page } = await openPage(browser, dir, fs.readFileSync(game.path), 1, P.seedRandom);
  const cdp = await ctx.newCDPSession(page);
  if (o.profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  try {
    const t0 = performance.now();
    await page.goto(BASE + 'index.html?classic', { waitUntil: 'commit' });
    await page.waitForFunction(P.loaded, null, { timeout: 60000, polling: 'raf' });
    await page.evaluate(frames);
    const load = performance.now() - t0;
    const rand = prng(7), clicks = [];
    for (let i = 0; i < Number(o.clicks ?? 20); i++) {
      const n = await page.evaluate(P.clickables, -1);
      if (!n) break;
      clicks.push(await page.evaluate(`(async () => { const t = performance.now(); (${P.clickables})(${Math.floor(rand() * n)}); await (${frames})(); return performance.now() - t; })()`));
      await page.evaluate(P.closeDialog);
      await page.waitForTimeout(150);
    }
    const profile = o.profile ? (await cdp.send('Profiler.stop')).profile : null;
    return { load, click: median(clicks), worst: Math.max(0, ...clicks), profile };
  } finally { await ctx.close(); }
}
function top(profile, n = 25) {
  const own = new Map(), name = new Map(profile.nodes.map((x) => [x.id, `${x.callFrame.functionName || '(anonymous)'} ${x.callFrame.url.split('/').pop()}:${x.callFrame.lineNumber + 1}:${x.callFrame.columnNumber + 1}`]));
  profile.samples.forEach((id, i) => own.set(name.get(id), (own.get(name.get(id)) ?? 0) + profile.timeDeltas[i] / 1000));
  return [...own].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => `    ${ms.toFixed(0).padStart(6)} ms  ${k}`).join('\n');
}
for (const game of games) {
  console.log(`${game.id} (${game.choices} choices)`);
  for (const [name, dir] of builds) {
    const runs = [];
    for (let i = 0; i < Number(o.runs ?? 3); i++) runs.push(await measure(dir, game));
    const m = (key) => median(runs.map((r) => r[key])).toFixed(0);
    console.log(`  load ${m('load').padStart(6)} ms, click ${m('click').padStart(4)} / ${m('worst').padStart(5)} ms  ${name}`);
    if (o.profile) console.log(top(runs[0].profile));
  }
}
await browser.close();
