// What the players of one worker have seen, as counts that can be added to those of another; and the Stats made of all of them.
import type { CardStats, Closer, Example, PointStats, RowStats, SectionStats, Spread, Stats, Style } from './types';

/** value → how many times. */
export type Counts = Map<number, number>;
export type CardTally = { id: string; row: string; parent?: string; there: number; open: number; dear: number; closed: number; given: number; taken: number; clicks: number; dead: number; by: Map<string, number>; short: Map<string, { price: Counts; left: Counts; n: number }>; /** The first play in which it stayed shut. */ shutIn?: number };
export type RowTally = { id: string; there: number; none: number; shut: number; full: number; single: number; taken: Counts };
export type PlaceTally = { n: number; styles: Partial<Record<Style, Counts>> };
export type PointTally = { id: string; isMoney: boolean; start: number; places: Map<string, PlaceTally>; gained: Counts; spent: Counts; short: number; untouched: number; /** The play in which it was gone first, and after how many rows. */ goneIn?: { run: number; at: number } };
export type Tally = { /** Rows as they stand on the page. */ order: string[]; runs: Partial<Record<Style, number>>; broken: number; cards: CardTally[]; rows: RowTally[]; points: PointTally[]; /** By the number of the play; `size`: cards taken. */ plays: Map<number, Example & { size: number }> };

export const count = <K>(map: Map<K, number>, key: K, n = 1) => { map.set(key, (map.get(key) ?? 0) + n); };
/** The end of a play among the places of a point type. */
export const END = '';

const addCounts = <K>(to: Map<K, number>, from: Map<K, number>) => { for (const [key, n] of from) count(to, key, n); };
const addNumbers = (to: any, from: any, keys: string[]) => { for (const key of keys) to[key] += from[key]; };

/** Adds `b` to `a`. Both are of the same project, so their lists are alike. */
export function addTally(a: Tally, b: Tally): Tally {
    for (const style in b.runs) a.runs[style as Style] = (a.runs[style as Style] ?? 0) + b.runs[style as Style]!;
    a.broken += b.broken;
    a.cards.forEach((card, i) => {
        const other = b.cards[i];
        addNumbers(card, other, ['there', 'open', 'dear', 'closed', 'given', 'taken', 'clicks', 'dead']);
        addCounts(card.by, other.by);
        if (other.shutIn !== undefined) card.shutIn = Math.min(card.shutIn ?? Infinity, other.shutIn);
        for (const [point, { price, left, n }] of other.short) {
            const own = card.short.get(point) ?? { price: new Map(), left: new Map(), n: 0 };
            addCounts(own.price, price);
            addCounts(own.left, left);
            own.n += n;
            card.short.set(point, own);
        }
    });
    a.rows.forEach((row, i) => {
        addNumbers(row, b.rows[i], ['there', 'none', 'shut', 'full', 'single']);
        addCounts(row.taken, b.rows[i].taken);
    });
    a.points.forEach((point, i) => {
        const other = b.points[i];
        addNumbers(point, other, ['short', 'untouched']);
        addCounts(point.gained, other.gained);
        if (other.goneIn && (!point.goneIn || other.goneIn.at < point.goneIn.at || (other.goneIn.at === point.goneIn.at && other.goneIn.run < point.goneIn.run))) point.goneIn = other.goneIn;
        addCounts(point.spent, other.spent);
        for (const [row, { n, styles }] of other.places) {
            const own = point.places.get(row) ?? { n: 0, styles: {} };
            own.n += n;
            for (const style in styles) addCounts(own.styles[style as Style] ??= new Map(), styles[style as Style]!);
            point.places.set(row, own);
        }
    });
    for (const [run, one] of b.plays) a.plays.set(run, one);
    return a;
}

const total = (counts: Counts) => { let n = 0; for (const x of counts.values()) n += x; return n; };
export function spreadOf(counts: Counts): Spread {
    const sorted = [...counts].sort((a, b) => a[0] - b[0]), n = total(counts);
    const at = (share: number) => {
        let seen = 0;
        for (const [value, times] of sorted) if ((seen += times) >= share * n) return value;
        return 0;
    };
    return { q1: at(.25), median: at(.5), q3: at(.75) };
}

function placeOf({ n, styles }: PlaceTally): Omit<SectionStats, 'row'> {
    const all: Counts = new Map(), medians: SectionStats['styles'] = {};
    for (const style in styles) {
        const own = styles[style as Style]!;
        addCounts(all, own);
        medians[style as Style] = spreadOf(own).median;
    }
    let empty = 0;
    for (const [left, times] of all) if (left <= 0) empty += times;
    return { n, left: spreadOf(all), empty, styles: medians };
}

/** What a panel shows of plays without filling the memory. */
const MOST = 40;

export function statsOf(tally: Tally, more: Pick<Stats, 'seed' | 'ms' | 'isCut'>): Stats {
    const plays = [...tally.plays].sort((a, b) => a[0] - b[0]), examples: Example[] = [], shown = new Map<number, number>();
    const show = (run: number | undefined) => {
        const one = run === undefined ? undefined : tally.plays.get(run);
        if (!one || (!shown.has(run!) && examples.length >= MOST)) return {};
        if (!shown.has(run!)) shown.set(run!, examples.push({ style: one.style, seed: one.seed, code: one.code }) - 1);
        return { example: shown.get(run!)! };
    };
    // Typical: as many cards as half of its kind take.
    for (const style in tally.runs) {
        const own = plays.filter(([, one]) => one.style === style).sort((a, b) => a[1].size - b[1].size || a[0] - b[0]);
        show(own[own.length >> 1]?.[0]);
    }
    const at = new Map(tally.order.map((id, i) => [id, i]));
    const points = tally.points.map(({ places, gained, spent, goneIn, ...point }): PointStats => ({
        ...point, most: Math.max(0, ...gained.keys()), gained: spreadOf(gained), spent: spreadOf(spent),
        sections: [...places].filter(([row]) => row !== END).sort(([a], [b]) => at.get(a)! - at.get(b)!).map(([row, place]) => ({ row, ...placeOf(place) })),
        end: placeOf(places.get(END) ?? { n: 0, styles: {} }),
        ...(point.isMoney && show(goneIn?.run)),
    }));
    const cards = tally.cards.map(({ by, short, shutIn, ...card }): CardStats => {
        const [worst] = [...short].sort((a, b) => b[1].n - a[1].n);
        const closers = [...by].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5).map(([key, n]): Closer => ({ id: key.slice(1), how: key[0] === '+' ? 'needs' : 'against', n }));
        return { ...card, by: closers, ...(worst && { short: { point: worst[0], price: spreadOf(worst[1].price).median, left: spreadOf(worst[1].left).median, n: worst[1].n } }), ...(card.there && card.open + card.given < card.there / 20 && show(shutIn)) };
    });
    const rows = tally.rows.map((row): RowStats => ({ ...row, taken: spreadOf(row.taken), most: Math.max(0, ...row.taken.keys()) }));
    const runs = Object.values(tally.runs).reduce((sum, n) => sum + n, 0);
    // A long tail that few came to: a page nobody turned, or a story that branches. Its numbers are those of a few.
    const last = rows.findLastIndex(({ there }) => there >= runs / 2), tail = rows.slice(last + 1);
    const lost = last >= 0 && tail.length >= Math.max(4, rows.length / 5) ? { row: rows[last].id, n: Math.max(...tail.map(({ there }) => there)) } : undefined;
    return { runs, styles: tally.runs, broken: tally.broken, ...(lost && { lost }), cards, rows, points, examples, ...more };
}
