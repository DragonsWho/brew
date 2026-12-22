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

const o = JSON.parse(process.env.ENGINE_JOB!) as { games: { id: string; path: string }[]; steps: number; seed: number; flags: string[]; out: string; dump?: number; cov?: boolean; entry: string };
const a = app as any;

function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Virtual time: a delay of a game (fade, "select after a delay") passes at once, the earliest first, one per tick.
let now = 0, seq = 0;
const timers = new Map<number, { due: number; f: () => void }>();
const g = globalThis as any;
g.setTimeout = (f: any, ms = 0, ...rest: any[]) => { timers.set(++seq, { due: now + ms, f: () => f(...rest) }); return seq; };
g.clearTimeout = (id: number) => { timers.delete(id); };
g.requestAnimationFrame = (f: any) => g.setTimeout(() => f(now), 16);
g.cancelAnimationFrame = g.clearTimeout;
Date.now = () => now;
async function tick() {
  await new Promise<void>((r) => setImmediate(r));
  let next: number | undefined;
  for (const [id, t] of timers) if (next === undefined || t.due < timers.get(next)!.due) next = id;
  if (next === undefined) return;
  const t = timers.get(next)!;
  timers.delete(next);
  now = Math.max(now, t.due);
  t.f();
}

/** Texts and pictures do not take part in play: shorter ones make the state cheap to compare. */
function strip(v: any) {
  if (Array.isArray(v)) v.forEach(strip);
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) {
    if (typeof v[k] === 'string' && v[k].length > 60 && !/^(activate|deactivate)ThisChoice$|^(expValue|customReq)/.test(k)) v[k] = v[k].slice(0, 8);
    else strip(v[k]);
  }
}
const light = () => JSON.stringify([a.pointTypes, a.words, a.variables, [...activatedMap], [...tmpActivatedMap]]);
const state = () => JSON.stringify([a.rows, a.backpack, a.pointTypes, a.words, a.variables, a.groups, a.styling, a.showAllAddons, a.btnBackpackIsOn, a.hideBackpackBtn, a.fadeTransitionColor, a.fadeTransitionIsOn, a.fadeTransitionTime, [...activatedMap], [...tmpActivatedMap]]);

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
let lost = 0;
process.on('unhandledRejection', (e: any) => { lost++; if (lost < 4) fs.appendFileSync(`${o.out}.errors`, `${e?.stack ?? e}\n`); });

it('plays', async () => {
  const covered = o.cov ? await coverage() : undefined;
  const select = await import(/* @vite-ignore */ `$core/store/engine/select.ts`);
  const { loadActivated } = await import(/* @vite-ignore */ o.entry);
  for (const game of o.games) {
    const rnd = prng(o.seed), own = prng(o.seed + 1);
    Math.random = own;
    timers.clear();
    now = 0;
    const trace: string[] = [];
    let error = '';
    const settle = async (task: Promise<unknown>) => {
      let open = true;
      task.catch((e) => { error = String(e?.message ?? e).slice(0, 120); }).finally(() => { open = false; });
      for (let i = 0; i < 400 && (open || timers.size || i < 4); i++) {
        await tick();
        if (wordDialog.currentDialog === 'none' && imgDialog.currentDialog === 'none') continue;
        const action = rnd() < 0.7 ? 'accept' : rnd() < 0.5 ? 'deselect' : 'cancel';
        if (wordDialog.currentDialog !== 'none') (wordDialog as any).cFunc({ detail: { action } }, 'typed');
        if (imgDialog.currentDialog !== 'none') { (imgDialog as any).cFunc?.({ detail: { action } }); imgDialog.currentDialog = 'none'; }
      }
      return !open;
    };
    try {
      const project = JSON.parse(fs.readFileSync(game.path, 'utf8'));
      strip(project);
      await settle(initializeApp(project));
      const ids = [...choiceMap.keys()].sort();
      const special = ids.filter((id) => o.flags.some((f) => (choiceMap.get(id)!.choice as any)[f] === true));
      for (let i = 0; i < o.steps && ids.length; i++) {
        let name: string, task: Promise<unknown>;
        const x = rnd();
        if (i % 25 === 24) {
          const code = getSelectedObjectId();
          name = 'load';
          task = loadActivated(code);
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
        lost = 0;
        const done = await settle(task);
        // The whole state takes far longer to write down than the action itself.
        const s = o.dump !== undefined || i % 4 === 3 ? state() : light();
        trace.push(`${name}${done ? '' : ' UNFINISHED'}${error ? ` ERROR ${error}` : ''}${lost ? ` LOST ${lost}` : ''} ${createHash('md5').update(s).digest('hex').slice(0, 12)}`);
        if (o.dump === i) fs.writeFileSync(`${o.out}.state`, s);
      }
    } catch (e: any) {
      trace.push(`CRASH ${String(e?.message ?? e).slice(0, 200)}`);
    }
    fs.appendFileSync(o.out, JSON.stringify({ id: game.id, trace }) + '\n');
  }
  if (covered) fs.writeFileSync(`${o.out}.cov`, JSON.stringify(await covered()));
});
