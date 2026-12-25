// One side of the engine bench: plays its share of the games with seeded random actions on `$core` alone, no page, and
// writes a hash of the whole game state after every action. See bench.mjs.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { it } from 'vitest';
import { activatedMap, app, choiceMap, tmpActivatedMap } from '$core/store/state/app.svelte';
import { imgDialog, wordDialog } from '$core/store/state/ui.svelte';
import { initializeApp } from '$core/store/format/load';
import { checkRequirements } from '$core/store/engine/requirements';
import { cleanActivated } from '$core/store/engine/activation';
import { getSelectedObjectId } from '$core/store/text/labels';
import { prng, randomGame } from './random-game.mjs';

const o = JSON.parse(process.env.ENGINE_JOB!) as { games: { id: string; path?: string; random?: number }[]; steps: number; seed: number; flags: string[]; out: string; dump?: number; cov?: boolean; shrink?: string; entry: string };
const a = app as any;

// Virtual time: a delay of a game (fade, "select after a delay") passes at once, the earliest first, one per tick.
let now = 0, seq = 0;
const timers = new Map<number, { due: number; f: () => void }>();
const g = globalThis as any;
g.setTimeout = (f: any, ms = 0, ...rest: any[]) => { timers.set(++seq, { due: now + ms, f: () => f(...rest) }); return seq; };
g.clearTimeout = (id: number) => { timers.delete(id); };
g.requestAnimationFrame = (f: any) => g.setTimeout(() => f(now), 16);
g.cancelAnimationFrame = g.clearTimeout;
Date.now = () => now;
/** Every promise that can go on has gone on: a timer and a click are separate events in a browser too. */
const settled = () => new Promise<void>((r) => setImmediate(r));
/** The next timer; those without a delay go along with it, one more or less of them changes nothing. */
async function tick() {
  for (;;) {
    await settled();
    let next: number | undefined;
    for (const [id, t] of timers) if (next === undefined || t.due < timers.get(next)!.due) next = id;
    if (next === undefined) return;
    const t = timers.get(next)!;
    timers.delete(next);
    const waited = t.due > now;
    now = Math.max(now, t.due);
    t.f();
    await settled();
    if (waited || lookups > LOOKUPS) return;
  }
}

/** Texts and pictures do not take part in play: shorter ones make the state cheap to compare. */
function strip(v: any) {
  if (Array.isArray(v)) v.forEach(strip);
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) {
    if (typeof v[k] === 'string' && v[k].length > 60 && !/^(activate|deactivate)ThisChoice$|^(expValue|customReq)/.test(k)) v[k] = v[k].slice(0, 8);
    else strip(v[k]);
  }
}
// The author's template and width, kept while a choice has changed them: before #28 "clear" left them in the project.
// `paid` is only the engine's note of what a score has cost (#47).
const OWN_LOOK = /,"default(?:Template|Width)":(?:"[^"]*"|\d+)|,"paid":\[[^\]]*\]/g;
const light = () => JSON.stringify([a.pointTypes, a.words, a.variables, [...activatedMap], [...tmpActivatedMap]]);
// The order of the fields does not matter; sorting them is too slow for the projects of the corpus, so only a game played alone (bench.mjs) has them sorted.
const sorted = (_: string, v: any) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);
const state = () => JSON.stringify([a.rows, a.backpack, a.pointTypes, a.words, a.variables, a.groups, a.styling, a.showAllAddons, a.btnBackpackIsOn, a.hideBackpackBtn, a.fadeTransitionColor, a.fadeTransitionIsOn, a.fadeTransitionTime, [...activatedMap], [...tmpActivatedMap]], o.games[0]?.path && !o.alone ? undefined : sorted);

/** Blocks of core/store/engine nobody has run, as the text of the compiled module: { file: [[start, end]], source }. */
async function coverage() {
  const session = new (await import('node:inspector')).default.Session();
  session.connect();
  const post = (method: string, params = {}) => new Promise<any>((ok, no) => session.post(method, params, (e, r) => (e ? no(e) : ok(r))));
  await post('Profiler.enable');
  await post('Debugger.enable');
  await post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
  return async () => {
    const files: Record<string, { source: string; ranges: [number, number, number][] }> = {};
    for (const s of (await post('Profiler.takePreciseCoverage')).result) {
      const file = /core\/store\/engine\/([\w-]+\.ts)/.exec(s.url)?.[1];
      if (!file) continue;
      const source = (await post('Debugger.getScriptSource', { scriptId: s.scriptId })).scriptSource;
      files[file] = { source, ranges: s.functions.flatMap((f: any) => f.ranges.map((r: any) => [r.startOffset, r.endOffset, r.count])) };
    }
    return files;
  };
}

// No sound in Node: any property of the stub is a function that returns the stub.
const silent: any = new Proxy(function () {}, { get: (_, k) => (k === 'then' || typeof k === 'symbol' ? undefined : silent), apply: () => silent, construct: () => silent, set: () => true });
(globalThis as any).AudioContext = silent;

// Errors of tasks nobody waits for count too.
let lost = 0, stacks = 0;
process.on('unhandledRejection', (e: any) => { lost++; if (lost < 4) fs.appendFileSync(`${o.out}.errors`, `${e?.stack ?? e}\n`); });

// An endless loop of the engine becomes an error: an action that looks choices up this often never ends.
const LOOKUPS = o.games[0]?.path ? 20_000_000 : 30_000;
let lookups = 0;
for (const map of [choiceMap, activatedMap] as any[]) {
  const get = map.get;
  map.get = function (key: string) {
    if (++lookups > LOOKUPS) throw new Error('endless loop');
    return get.call(this, key);
  };
}

const select = await import(/* @vite-ignore */ `$core/store/engine/select.ts`);
const { loadActivated } = await import(/* @vite-ignore */ o.entry);

/** Loads the project and plays seeded random actions; one line per action: what, errors, hash of the state after it. */
async function playGame(project: any, seed: number, full: boolean) {
  const rnd = prng(seed);
  Math.random = prng(seed + 1);
  timers.clear();
  now = 0;
  const trace: string[] = [];
  let error = '';
  const settle = async (task: Promise<unknown>) => {
    let open = true;
    task.catch((e) => { error = String(e?.message ?? e).slice(0, 120); if (++stacks < 4) fs.appendFileSync(`${o.out}.errors`, `${e?.stack ?? e}\n`); }).finally(() => { open = false; });
    for (let i = 0; i < 400 && lookups <= LOOKUPS && (open || timers.size || i < 4); i++) {
      await tick();
      if (wordDialog.currentDialog === 'none' && imgDialog.currentDialog === 'none') continue;
      const action = rnd() < 0.7 ? 'accept' : rnd() < 0.5 ? 'deselect' : 'cancel';
      if (wordDialog.currentDialog !== 'none') (wordDialog as any).cFunc({ detail: { action } }, 'typed');
      await settled();
      if (imgDialog.currentDialog !== 'none') { (imgDialog as any).cFunc?.({ detail: { action } }); imgDialog.currentDialog = 'none'; }
    }
    return !open;
  };
  try {
    lookups = 0;
    await settle(initializeApp(project));
    const ids = [...choiceMap.keys()].sort();
    const special = ids.filter((id) => o.flags.some((f) => (choiceMap.get(id)!.choice as any)[f] === true));
    for (let i = 0; i < o.steps && ids.length; i++) {
      let name: string, task: Promise<unknown>;
      const x = rnd();
      lookups = lost = 0;
      if (i % 25 === 24) {
        name = 'load';
        task = loadActivated(getSelectedObjectId());
      } else if (i % 60 === 50) {
        name = 'clean';
        task = cleanActivated();
      } else {
        const from = special.length && x < 0.6 ? special : ids;
        let id = '';
        for (let k = 0; k < 12; k++) {
          id = from[Math.floor(rnd() * from.length)];
          const c = choiceMap.get(id)?.choice as any;
          if (c && (c.isActive || checkRequirements(c.requireds))) break;
        }
        const m = choiceMap.get(id);
        if (!m) continue;
        // Sometimes the click comes from a result row that shows the choice.
        const result = a.rows.find((r: any) => r.isResultRow);
        const row = result && rnd() < 0.15 ? result : m.row;
        const c = m.choice as any, opts = { linkedObjects: [] };
        const op = c.isSelectableMultiple ? (rnd() < 0.7 ? 'selectedOneMore' : 'selectedOneLess') : c.isActive ? 'deselectObject' : 'selectObject';
        name = `${op} ${id}${row === result ? ' (result row)' : ''}`;
        task = select[op](c, row, opts);
      }
      error = '';
      const done = await settle(task);
      if (lookups > LOOKUPS) {
        trace.push(`${name} LOOP`);
        break;
      }
      // The whole state takes far longer to write down than the action itself.
      const s = full || i % 4 === 3 ? state().replace(OWN_LOOK, '') : light();
      trace.push(`${name}${done ? '' : ' UNFINISHED'}${error ? ` ERROR ${error}` : ''}${lost ? ` LOST ${lost}` : ''} ${createHash('md5').update(s).digest('hex').slice(0, 12)}`);
      if (o.dump === i) fs.writeFileSync(`${o.out}.state`, s);
    }
  } catch (e: any) {
    trace.push(`CRASH ${String(e?.message ?? e).slice(0, 200)}`);
  }
  return trace;
}

/** Takes everything out of a random project that the given trouble (a regex on the trace) does not need. */
async function shrink(project: any, seed: number, trouble: RegExp) {
  const has = async (p: any) => (await playGame(structuredClone(p), seed, false)).some((l) => trouble.test(l));
  if (!(await has(project))) return;
  const keep = new Set(['id', 'title', 'isActive', 'multipleUseVariable', 'parentId', 'isSelectable', 'objects', 'allowedChoices', 'currentChoices', 'value', 'idx', 'type', 'required', 'operator', 'startingSum']);
  const parts = (p: any) => {
    const out: [any, string | number][] = [];
    p.rows.forEach((r: any, i: number) => out.push([p.rows, i]));
    for (const r of p.rows) r.objects.forEach((_: any, i: number) => out.push([r.objects, i]));
    const owners = p.rows.flatMap((r: any) => [r, ...r.objects.flatMap((c: any) => [c, ...c.addons])]);
    for (const c of owners) for (const list of ['addons', 'scores', 'requireds']) (c[list] ?? []).forEach((_: any, i: number) => out.push([c[list], i]));
    for (const c of owners) for (const k of Object.keys(c)) if (!keep.has(k) && !(Array.isArray(c[k]) && !c[k].length && ['addons', 'scores', 'requireds'].includes(k)) && !['addons', 'scores', 'requireds'].includes(k)) out.push([c, k]);
    return out;
  };
  let best = structuredClone(project);
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < parts(best).length; i++) {
      const next = structuredClone(best);
      const [owner, key] = parts(next)[i];
      if (Array.isArray(owner)) owner.splice(key as number, 1); else delete owner[key];
      if (await has(next)) { best = next; again = true; i--; }
    }
  }
  return best;
}

it('plays', async () => {
  const covered = o.cov ? await coverage() : undefined;
  for (const game of o.games) {
    const project = game.path ? JSON.parse(fs.readFileSync(game.path, 'utf8')) : randomGame(game.random!);
    if (game.path) strip(project);
    const seed = o.seed + (game.random ?? 0);
    if (o.shrink) {
      const small = await shrink(project, seed, new RegExp(o.shrink));
      fs.appendFileSync(o.out, JSON.stringify({ id: game.id, project: small, trace: small ? await playGame(structuredClone(small), seed, true) : [] }) + '\n');
      continue;
    }
    const trace = await playGame(project, seed, o.dump !== undefined || !game.path);
    fs.appendFileSync(o.out, JSON.stringify({ id: game.id, trace }) + '\n');
  }
  if (covered) fs.writeFileSync(`${o.out}.cov`, JSON.stringify(await covered()));
});
