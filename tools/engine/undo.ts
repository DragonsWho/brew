// Undo while a game is played, on real games: plays a while, edits, undoes, does again; the whole state of the game must come back.
// Run by undo.mjs, which gives each process its share of the games.
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { it } from 'vitest';
import { app, activatedMap, choiceMap, tmpActivatedMap } from '$core/store/state/app.svelte';
import { imgDialog, wordDialog } from '$core/store/state/ui.svelte';
import { NotAProject, readProject } from '$core/store/format/read';
import { initializeApp } from '$core/store/format/load';
import { checkRequirements } from '$core/store/engine/requirements';
import { deselectObject, selectedOneLess, selectedOneMore, selectObject } from '$core/store/engine/select';
import { loadActivated } from '$core/store/engine/load-build';
import { getSelectedObjectId } from '$core/store/text/labels';
import type { Choice, Score } from '$core/store/types';
import { installEditorHooks } from '$lib/store/editor/install';
import { closeStep, history, mark, redo, undo, watchHistory } from '$lib/store/editor/history.svelte';
import { addChoice } from '$lib/store/editor/rows';
import { canReprice, putPrice, removeChoice, repriceScore, setStart } from '$lib/store/editor/objects';
import { prng } from './random-game.mjs';

const o = JSON.parse(process.env.UNDO_JOB!) as { files: string[]; out: string; clicks: number };
const a = app as any, g = globalThis as any;

// Virtual time, as in play.ts.
let now = 0, seq = 0;
const timers = new Map<number, { due: number; f: () => void }>();
// Not those that come again and again (auto save).
g.setTimeout = (f: any, ms = 0, ...rest: any[]) => { seq++; if (ms < 60_000) timers.set(seq, { due: now + ms, f: () => f(...rest) }); return seq; };
g.clearTimeout = (id: number) => { timers.delete(id); };
g.requestAnimationFrame = (f: any) => g.setTimeout(() => f(now), 16);
g.cancelAnimationFrame = g.clearTimeout;
Date.now = () => now;
const silent: any = new Proxy(function () {}, { get: (_, k) => (k === 'then' || typeof k === 'symbol' ? undefined : silent), apply: () => silent, construct: () => silent, set: () => true });
g.AudioContext = silent;
process.on('unhandledRejection', () => {});
// happy-dom does not know an escaped quote in a selector ([data-card="\\"Head\\""]); nothing is drawn here, so nothing is found either way.
const find = document.querySelector.bind(document);
document.querySelector = ((selector: string) => { try { return find(selector); } catch { return null; } }) as never;
// An endless loop of the engine (known-issues) becomes an error, as in play.ts.
let lookups = 0;
for (const map of [choiceMap, activatedMap] as any[]) {
    const get = map.get;
    map.get = function (key: string) { if (++lookups > 20_000_000) throw new Error('endless loop'); return get.call(this, key); };
}
const settled = () => new Promise<void>((r) => setImmediate(r));
async function settle(task: Promise<unknown> | void) {
    lookups = 0;
    let open = true, error: any;
    Promise.resolve(task).catch((e) => { error = e; }).finally(() => { open = false; });
    for (let i = 0; i < 600 && (open || timers.size || i < 3); i++) {
        await settled();
        let next: number | undefined;
        for (const [id, t] of timers) if (next === undefined || t.due < timers.get(next)!.due) next = id;
        if (next !== undefined) { const t = timers.get(next)!; timers.delete(next); now = Math.max(now, t.due); t.f(); await settled(); }
        const accept = { detail: { action: 'accept' } } as any;
        if (wordDialog.currentDialog !== 'none') { (wordDialog as any).cFunc(accept, 'typed'); wordDialog.currentDialog = 'none'; }
        if (imgDialog.currentDialog !== 'none') { (imgDialog as any).cFunc?.(accept); imgDialog.currentDialog = 'none'; }
    }
    if (error) throw error;
    if (open) throw new Error('unfinished');
}
/** What the player sees of it. */
const brief = () => ({ taken: Object.fromEntries([...activatedMap].map(([id, how]) => [id, how.multiple])), points: Object.fromEntries(a.pointTypes.map((x: any) => [x.id, x.startingSum])) });
function strip(v: any) {
    if (Array.isArray(v)) v.forEach(strip);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) {
        if (typeof v[k] === 'string' && v[k].length > 60 && !/^(activate|deactivate)ThisChoice$|^(expValue|customReq)/.test(k)) v[k] = v[k].slice(0, 8);
        else strip(v[k]);
    }
}
const state = () => JSON.stringify({ taken: [...activatedMap], waiting: [...tmpActivatedMap].filter(([id]) => choiceMap.has(id)), points: a.pointTypes, words: a.words, variables: a.variables, rows: a.rows, backpack: a.backpack, groups: a.groups, styling: a.styling,
    shown: [a.showAllAddons, a.btnBackpackIsOn, a.hideBackpackBtn] });
// A flag that is not there, off or at zero is the same to the engine.
const EDITOR = /\.is(Simple)?Edit(ModeOn|Mode)$/;
const isNothing = (x: any) => !x || x === '0' || typeof x === 'object' && !Object.values(x).some((y) => !isNothing(y));
/** Path and values of the first few differences. */
const compare = (x: string, y: string) => (x === y ? [] : differ(JSON.parse(x), JSON.parse(y)));
function differ(x: any, y: any, at = '', out: string[] = []): string[] {
    if (out.length > 5 || Object.is(x, y)) return out;
    if (x && y && typeof x === 'object' && typeof y === 'object') {
        for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) differ(x[k], y[k], `${at}.${/^\d+$/.test(k) && x[k]?.id ? x[k].id : k}`, out);
        return out;
    }
    if (EDITOR.test(at) || !!x && !!y && typeof x !== 'object' && typeof y !== 'object' && Math.abs(Number(x) - Number(y)) < 1e-6 || isNothing(x) && isNothing(y)) return out;
    out.push(`${at}: ${JSON.stringify(x)?.slice(0, 80)} > ${JSON.stringify(y)?.slice(0, 80)}`);
    return out;
}

const all = () => [...app.rows].flatMap((row) => row.objects.map((choice) => ({ row, choice })));
/** Its first price is a number of the author's: not rolled, not counted by a formula. */
const isPriced = (x: Choice) => !!x.scores.length && !x.scores[0].isRandom && !x.scores[0].useExpression;
const EDITS: Record<string, (rnd: () => number) => unknown> = {
    'new card': () => { const row = app.rows.at(-1)!; addChoice(row); row.objects.at(-1)!.title = 'New'; },
    'rule of another card': (rnd) => { const c = of(rnd, (x) => !x.isActive); if (c) c.choice.requireds.push({ type: 'id', reqId: 'nothing', required: true, requireds: [] } as never); return c; },
    'another card deleted': (rnd) => { const c = of(rnd, (x) => !x.isActive && !x.addons.some((y) => (y as any).isActive)); if (c) removeChoice(c.row, c.row.objects.indexOf(c.choice)); return c; },
    'price of another card': (rnd) => { const c = of(rnd, (x) => !x.isActive && isPriced(x)); if (c) repriceScore(c.choice, c.choice.scores[0], Number(c.choice.scores[0].value) + 3); return c; },
    'price of a taken card': (rnd) => { const c = of(rnd, (x) => x.isActive && isPriced(x) && canReprice(x, x.scores[0] as Score)); if (c) repriceScore(c.choice, c.choice.scores[0] as Score, Number(c.choice.scores[0].value) + 3); return c; },
    'new price of a taken card': (rnd) => { const c = of(rnd, (x) => x.isActive); if (c && app.pointTypes[0]) putPrice(c.choice, app.pointTypes[0].id, 2); return c; },
    'start of a point': () => { if (app.pointTypes[0]) setStart(app.pointTypes[0], Number(app.pointTypes[0].initValue) + 7); },
};
function of(rnd: () => number, is: (c: Choice) => boolean) {
    const list = all().filter((x) => is(x.choice));
    return list[Math.floor(rnd() * list.length)];
}

it('undoes', async () => {
    installEditorHooks();
    for (const file of o.files) {
        const result: Record<string, unknown> = { file };
        try {
            const project = JSON.parse(gunzipSync(fs.readFileSync(file)).toString());
            strip(project);
            const source = JSON.stringify(project);
            timers.clear();
            const rnd = prng(parseInt(file.split('/').at(-1)!.slice(0, 6), 16));
            Math.random = prng(7);
            await settle(initializeApp(readProject(project).project));
            const stop = watchHistory();
            closeStep(true);
            const ids = [...choiceMap.keys()], first = mark(), clicks: [string, boolean][] = [];
            // What is taken after each click: another price may open or shut a card, from there on it is another play.
            let path: string[] = [];
            const click = async (id: string, isLess: boolean) => {
                const at = choiceMap.get(id), c = at?.choice as any;
                if (!c) return;
                await settle((c.isSelectableMultiple ? isLess ? selectedOneLess : selectedOneMore : c.isActive ? deselectObject : selectObject)(c, at!.row, { linkedObjects: [] } as never)).catch((e) => { result.error = String(e).slice(0, 100); });
                closeStep(true);
                path.push(JSON.stringify([...activatedMap].map(([id, how]) => [id, how.multiple]).sort()));
            };
            const play = async (n: number) => {
                for (let i = 0; i < n && ids.length; i++) {
                    let id = '';
                    for (let k = 0; k < 12; k++) { id = ids[Math.floor(rnd() * ids.length)]; const c = choiceMap.get(id)?.choice; if (c && (c.isActive || checkRequirements(c.requireds))) break; }
                    clicks.push([id, rnd() >= .8]);
                    await click(...clicks.at(-1)!);
                }
            };
            await play(o.clicks);
            if (mark() !== first) result.step = differ(first.tree, mark().tree);
            result.taken = activatedMap.size;
            if (process.env.UNDO_REPLAY) { const before = state(); await settle(loadActivated(getSelectedObjectId())); const d = compare(before, state()); if (d.length) result.replay = d; }
            else for (const [name, edit] of Object.entries(EDITS)) {
                const before = state(), was = mark();
                edit(rnd);
                closeStep(true);
                if (mark() === was) continue;
                const after = state();
                const bad: string[] = [];
                const see = (word: string, want: string) => { const d = compare(want, state()); if (d.length) bad.push(word, ...d); };
                await settle(undo()); see('undo', before);
                await settle(redo()); see('redo', after);
                await settle(undo()); see('undo 2', before);
                if (bad.length) result[name] = bad;
            }
            // An edit, played on after it, undone: as if these clicks had been made without it. Not where dice decide.
            if (!process.env.UNDO_REPLAY && !JSON.stringify(project).includes('"isRandom":true') && !JSON.stringify(project).includes('"isActivateRandom":true')) {
                const was = mark();
                EDITS['price of a taken card'](rnd);
                closeStep(true);
                if (mark() !== was) {
                    await play(3);
                    const edited = path;
                    await settle(undo());
                    const seen = brief();
                    path = [];
                    stop();
                    await settle(initializeApp(readProject(JSON.parse(source)).project));
                    for (const one of clicks) await click(...one);
                    const d = differ(brief(), seen);
                    if (d.length && path.join() === edited.join()) result['played on'] = d;
                    else if (d.length) result.elsewhere = true;
                }
            }
            stop();
        } catch (e: any) { if (e instanceof NotAProject) result.foreign = true; else result.crash = String(e?.stack ?? e).slice(0, 300); }
        fs.appendFileSync(o.out, JSON.stringify(result) + '\n');
        if (result.crash) process.exit(); // what is left of it would spoil the next game
    }
}, 0);
