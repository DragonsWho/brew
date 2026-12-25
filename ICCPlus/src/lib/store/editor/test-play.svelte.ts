// Trying the game out in the editor: clear what is taken and bring it back, keep a play as a test build, go through one section
// by section. A play is a build code (core/store/text/labels.ts); the builds are kept in the project, players never see them.
import { activatedMap, app, choiceMap, rowMap } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { loadActivated } from '$core/store/engine/load-build';
import { rounded } from '$core/store/engine/recalculate';
import { isCounted, listed } from '$core/store/engine/targets';
import { getSelectedObjectId } from '$core/store/text/labels';
import type { Choice, PointType, Row } from '$core/store/types';
import { choiceName } from './labels';

export interface TestBuild { id: string; name: string; code: string; time: number }

const entriesOf = (code: string) => code.split(',').filter(Boolean);
/** "elf/ON#2/RS#…" → "elf"; the button of a row is named by its row. */
const idOf = (entry: string) => entry.split('/')[0];
const rowOf = (id: string): Row | undefined => rowMap.get(id) ?? choiceMap.get(id)?.row;

/** `last`: what was taken before it was cleared. `stage`: the row up to which a longer play stands now, `rest` is the part behind it. */
export const play = $state<{ last: string; stage?: string; rest: string; isBusy: boolean }>({ last: '', rest: '', isBusy: false });
export const forgetPlays = () => Object.assign(play, { last: '', stage: undefined, rest: '' });

const now = () => getSelectedObjectId();
export const countTaken = () => activatedMap.size;
async function busy(work: () => Promise<unknown>) {
    if (play.isBusy) return;
    play.isBusy = true;
    try { await work(); } finally { play.isBusy = false; }
}
const put = (code: string) => (code ? loadActivated(code) : cleanActivated());

/** The whole play: what is taken now and what waits behind the stage. */
export function whole(): string {
    const taken = entriesOf(now()), ids = new Set(taken.map(idOf));
    return [...taken, ...entriesOf(play.rest).filter((entry) => !ids.has(idOf(entry)))].join(',');
}
export const clearPlay = () => busy(async () => {
    const code = whole();
    await cleanActivated();
    if (code) Object.assign(play, { last: code, stage: undefined, rest: '' });
});
export const bringBack = () => busy(async () => {
    const { last } = play;
    await put(last);
    Object.assign(play, { last: '', stage: undefined, rest: '' });
});
export const loadPlay = (code: string) => busy(async () => {
    const before = whole();
    await put(code);
    Object.assign(play, { last: before && before !== code ? before : play.last, stage: undefined, rest: '' });
});

/** The part of a play up to a row, that row included. What a card up there has taken by itself stays with it, wherever it stands. */
export function upTo(code: string, row: Row): string {
    const at = app.rows.indexOf(row), entries = entriesOf(code), byId = new Map(entries.map((entry) => [idOf(entry), entry]));
    const kept = new Set<string>();
    const isIn = (id: string) => { const home = rowOf(id), i = home ? app.rows.indexOf(home) : -1; return i >= 0 && i <= at; };
    const keep = (id: string) => {
        if (kept.has(id) || !byId.has(id)) return;
        kept.add(id);
        const choice = choiceMap.get(id)?.choice;
        if (!choice?.activateOtherChoice) return;
        if (choice.isActivateRandom) for (const drawn of (/\/RND#([^/]*(?:\/(?:AND|RON)#[^/]*)*)/.exec(byId.get(id)!)?.[1] ?? '').split('/AND#')) keep(idOf(drawn));
        else for (const { choice: other } of listed(choice.activateThisChoice ?? '')) keep(other.id);
    };
    for (const id of byId.keys()) if (isIn(id)) keep(id);
    return entries.filter((entry) => kept.has(idOf(entry))).join(',');
}
/** Shows the play as it was when the player had done this row; without one, all of it. What was changed on the way stays changed. */
export const stageTo = (row?: Row) => busy(async () => {
    const code = whole(), part = row ? upTo(code, row) : code, ids = new Set(entriesOf(part).map(idOf));
    await put(part);
    const rest = entriesOf(code).filter((entry) => !ids.has(idOf(entry))).join(',');
    Object.assign(play, { stage: row && rest ? row.id : undefined, rest });
});

// ---- the sections of a play ----
export interface Section { row: Row; at: number; cards: string[]; /** Point type → what it has left after this row. */ left: Record<string, number>; isBehind: boolean }
/** What the taken card has paid, by point type; below zero: it has given. */
function paid(choice: Choice): [PointType, number][] {
    return (choice.scores ?? []).flatMap((score): [PointType, number][] => {
        const point = app.pointTypes.find(({ id }) => id === score.id);
        if (!point) return [];
        const value = score.appliedDiscount && score.discountScore !== undefined ? score.discountScore : score.value;
        if (score.paid) return [[point, score.paid.reduce((sum, value) => sum + (value ?? 0), 0)]];
        if (!isCounted(choice)) return score.isActive ? [[point, rounded(point, value)]] : [];
        return [[point, (score.isActiveMul ?? []).reduce((sum, isOn, use) => sum + (isOn ? rounded(point, score.mulValue?.[use] ?? value) * (score.multiplyByTimes ? use + 1 : 1) : 0), 0)]];
    });
}
/** Rows with something to take, and what each has left of the points. */
export function sections(): Section[] {
    const spent = new Map<Row, Map<string, number>>(), taken = new Map<Row, string[]>(), later = new Set(entriesOf(play.rest).map((entry) => rowOf(idOf(entry))));
    const pay = (row: Row, id: string, value: number) => { const at = spent.get(row) ?? spent.set(row, new Map()).get(row)!; at.set(id, (at.get(id) ?? 0) + value); };
    for (const [id, entry] of activatedMap) {
        const place = choiceMap.get(id);
        if (place) {
            taken.set(place.row, [...taken.get(place.row) ?? [], choiceName(place.choice as Choice)]);
            for (const [point, value] of paid(place.choice as Choice)) pay(place.row, point.id, value);
        } else if (entry.isRowButton && entry.rndPoint && rowMap.has(id)) pay(rowMap.get(id)!, entry.rndPoint, -(entry.pointNum ?? 0));
    }
    const left: Record<string, number> = Object.fromEntries(app.pointTypes.map((point) => [point.id, point.initValue ?? 0]));
    const stage = play.stage ? app.rows.findIndex(({ id }) => id === play.stage) : Infinity;
    return app.rows.flatMap((row, at) => {
        for (const [id, value] of spent.get(row) ?? []) left[id] -= value;
        const isOne = !row.isResultRow && !row.isGroupRow && (taken.has(row) || later.has(row) || !row.isInfoRow && row.objects.some((choice) => !choice.isNotSelectable));
        return isOne ? [{ row, at, cards: taken.get(row) ?? [], left: { ...left }, isBehind: at > stage }] : [];
    });
}

// ---- test builds ----
export const testBuilds = () => (app.editorBuilds ?? []) as TestBuild[];
/** A picture the player has given is not kept. */
const light = (code: string) => entriesOf(code).map((entry) => entry.split('/IMG#')[0]).join(',');
/** What tells this play from others: the first cards on the page that the player has clicked. */
function nameOf(code: string) {
    const taken = new Set(entriesOf(code).map(idOf));
    const names = app.rows.flatMap((row) => row.objects.filter((choice) => taken.has(choice.id) && !choice.isNotSelectable && !choice.isAutoActive && !choice.forcedActivated).map(choiceName));
    const name = names.slice(0, 3).join(', ');
    return name.length > 48 ? `${name.slice(0, 46)}…` : name || `Test ${testBuilds().length + 1}`;
}
export function keepBuild(code = whole(), name = nameOf(code)): TestBuild | undefined {
    if (!code) return;
    app.editorBuilds = [...testBuilds(), { id: crypto.randomUUID?.() ?? `${Date.now()}`, name, code: light(code), time: Date.now() }];
    return testBuilds().at(-1);
}
export function dropBuild(id: string) {
    const left = testBuilds().filter((build) => build.id !== id);
    if (left.length) app.editorBuilds = left;
    else delete app.editorBuilds;
}
/** Is this the play on the page? */
export const isPlayed = (build: TestBuild) => light(whole()).split(',').sort().join() === build.code.split(',').sort().join();
/** How many entries of a code this game does not know: of another version of it, or of another game. */
export const unknownIn = (code: string) => entriesOf(code).filter((entry) => !rowOf(idOf(entry)) && !app.variables.some(({ id }) => id === idOf(entry))).length;
