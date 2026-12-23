// Compares the styles of rows, choices and addons of two viewer builds: at load and after some clicks.
//   node tools/difftest/styles.mjs --ref <build|dist> --cand <build|dist> [--tier all] [--only x] [--random 60] [--clicks 12] [--jobs 6]
// --random N: N more projects, corpus games with every design field set at random. --known: without what #27 has changed.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import * as L from './lib.mjs';
import * as P from './page.mjs';

const o = L.args(process.argv.slice(2));
const builds = [L.resolveBuild(o.ref, 'viewer'), L.resolveBuild(o.cand, 'viewer')];
const { games } = L.loadCorpus(o);
const clicks = Number(o.clicks ?? 12);

// Design fields and their types: the *Styling types of types.ts.
const FIELDS = [...fs.readFileSync(path.join(L.ROOT, 'core/store/types.ts'), 'utf8').matchAll(/export type \w+Styling = \{([^}]*)\}/g)]
  .flatMap(([, body]) => [...body.matchAll(/^\s*(\w+)\??:\s*(\w+)/gm)].map(([, name, type]) => [name, type]));

function dress(project, seed) {
  const rnd = L.prng(seed);
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const color = () => '#' + Array.from({ length: 6 }, () => pick([...'0123456789ABCDEF'])).join('') + 'FF';
  const design = (s) => {
    for (const [name, type] of FIELDS) {
      if (type === 'boolean') { if (!/VisibleIsOn$/.test(name)) s[name] = rnd() < 0.4; }
      else if (type === 'number') s[name] = 1 + Math.floor(rnd() * 90);
      else if (/Color$/.test(name)) s[name] = color();
      else if (/Gradient/.test(name)) s[name] = pick(['', `90deg, ${color()}, ${color()}`, `90deg, ${color()}, ${color()});`]);
      else if (/Image$/.test(name)) s[name] = pick(['', 'images/x.png']);
      else if (/Align$/.test(name)) s[name] = pick(['left', 'center', 'right']);
      else if (/BorderStyle$/.test(name)) s[name] = pick(['solid', 'dotted', 'double']);
      else if (/ImageRepeat$/.test(name)) s[name] = pick(['stretch', 'round']);
      else if (/FillStyle$/.test(name)) s[name] = pick(['cover', 'contain']);
    }
    if (o.known) { // away from the fixes of known issue #27, to see everything else against an old build
      for (const look of ['sel', 'unsel', 'req']) s[`${look}FilterSepia`] = s[`${look}FilterGray`];
      s.addonImgObjectFillIsOn = s.useAddonBackgroundImage = s.addonGradientIsOn = false;
    }
    s.multiChoiceCounterPosition = Math.floor(rnd() * 5);
    return s;
  };
  design(project.styling);
  for (const row of project.rows) {
    if (rnd() < 0.3) Object.assign(row, { isPrivateStyling: true, privateFilterIsOn: true, privateObjectIsOn: true, privateRowIsOn: true, privateAddonIsOn: rnd() < 0.5, styling: design({ ...project.styling }) });
    row.template = 1 + Math.floor(rnd() * 5);
    for (const choice of row.objects) {
      choice.template = 1 + Math.floor(rnd() * 5);
      choice.image ||= 'images/x.png';
      if (rnd() < 0.2) choice.addonImgObjectFillHeight = 50;
      for (const addon of choice.addons ?? []) { addon.template = 1 + Math.floor(rnd() * 5); addon.image ||= 'images/x.png'; }
    }
  }
  return project;
}

function styles() {
  const sorted = (el) => [...el.style].sort().map((name) => `${name}: ${el.style.getPropertyValue(name)}`).join('; ');
  return [...document.querySelectorAll('.row-header, .row-header [style], .choice, .choice [style]')]
    .map((el) => `${el.tagName}.${[...el.classList].filter((c) => !/^(svelte|s)-/.test(c)).join('.')} { ${sorted(el)} }`);
}

const jobs = games.map((g) => ({ id: g.id, bytes: () => fs.readFileSync(g.path) }));
for (let i = 0; i < Number(o.random ?? 0); i++) {
  const g = games[(i * 7) % games.length];
  jobs.push({ id: `${g.id} design ${i}`, bytes: () => Buffer.from(JSON.stringify(dress(JSON.parse(fs.readFileSync(g.path, 'utf8')), i + 1))) });
}

const browser = await chromium.launch({ executablePath: L.CHROME, args: L.CHROME_ARGS });
async function record(build, job) {
  const { ctx, page } = await L.openPage(browser, build, job.data, 1, P.seedRandom);
  try {
    await page.goto(L.BASE + 'index.html?classic', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(P.loaded, null, { timeout: 60000, polling: 200 });
    const rnd = L.prng(1);
    const out = [await L.settle(page, styles)];
    for (let i = 0; i < clicks; i++) {
      if ((await page.evaluate(P.snapshot)).dialogs.length) await page.evaluate(P.closeDialog);
      const n = await page.evaluate(P.clickables);
      if (!n) break;
      await page.evaluate(P.clickables, Math.floor(rnd() * n));
      out.push(await L.settle(page, styles));
    }
    return out;
  } catch (e) {
    return [[`no load: ${String(e).slice(0, 80)}`]];
  } finally { await ctx.close(); }
}

let same = 0, elements = 0;
const different = [];
await Promise.all(Array.from({ length: Number(o.jobs ?? 6) }, async () => {
  for (let job; (job = jobs.shift());) {
    job.data = job.bytes();
    const [a, b] = await Promise.all(builds.map((build) => record(build, job)));
    elements += a.flat().length;
    let diff;
    for (let step = 0; step < a.length && !diff; step++) {
      const [x, y] = [a[step], b[step] ?? []];
      const at = x.findIndex((s, i) => s !== y[i]);
      if (at >= 0 || x.length !== y.length) diff = `step ${step}\n    ref  ${x[at]}\n    cand ${y[at]}`;
    }
    if (diff) { different.push(job.id); console.log(`DIFF ${job.id}: ${diff}`); } else same++;
    job.data = null;
  }
}));
await browser.close();
console.log(`same ${same}, different ${different.length}, styles compared ${elements}`);
process.exitCode = different.length ? 1 : 0;
