// What can be said of the prices without a play: what the author gives, what everything costs, which price stands out in its row.
import { itemsOf, moneyOf, priceOf } from './money';
import type { Stats } from './types';

export type RowPrices = {
    row: string;
    /** Cards with a price in these points, and what they cost: together, the least, the middle, the most. */
    count: number; sum: number; least: number; median: number; most: number;
    /** What its cards give together. */
    gives: number;
    /** What a player has when he comes here: the median of the plays; without them the start and half of all that was given on the way. */
    budget: number;
};
export type PointPrices = {
    id: string;
    isMoney: boolean;
    start: number;
    /** All that cards give if each is taken once, and how many cards that are. */
    gives: number; givers: number;
    /** All that cards cost if each is taken once. */
    costs: number; takers: number;
    rows: RowPrices[];
};
export type CardPrice = {
    id: string; row: string; point: string;
    /** Less than zero: it gives. */
    price: number;
    /** Of what a player has when he comes to its row; undefined if he has nothing. */
    share?: number;
    /** Far from the other prices of its row. */
    isOutlier?: 'dear' | 'cheap';
};
export type PriceTable = { points: PointPrices[]; cards: CardPrice[] };

export const median = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;

/** Far from its row: five times the dearest of the others, or a tenth of the cheapest. Prices in steps (5, 10, 50) are not. */
function outlier(price: number, others: number[]): CardPrice['isOutlier'] {
    if (others.length < 5) return;
    if (price >= 5 * Math.max(...others)) return 'dear';
    if (price * 10 <= Math.min(...others)) return 'cheap';
}

export function priceTable(project: any, stats?: Stats): PriceTable {
    const money = moneyOf(project), all = new Map<string, CardPrice[]>(), rowIds: string[] = (project.rows ?? []).map((row: any) => row.id);
    for (const { item, row } of itemsOf(project)) {
        const sums = new Map<string, number>();
        // A price with conditions is one of several: which one counts is known only in a play.
        for (const score of item.scores ?? []) if (!score.requireds?.length && priceOf(score)) sums.set(score.id, (sums.get(score.id) ?? 0) + priceOf(score));
        for (const [point, price] of sums) if (price) all.set(point, [...all.get(point) ?? [], { id: item.id, row: row.id, point, price }]);
    }
    const points = (project.pointTypes ?? []).map((point: any): PointPrices => {
        const cards = all.get(point.id) ?? [], start = Number(point.initValue ?? point.startingSum) || 0;
        const sections = stats?.points.find(({ id }) => id === point.id)?.sections;
        const rows: RowPrices[] = [];
        let given = 0;
        for (const id of rowIds) {
            const own = cards.filter((card) => card.row === id);
            if (!own.length) continue;
            const asked = own.filter(({ price }) => price > 0), prices = asked.map(({ price }) => price), gives = own.reduce((sum, { price }) => sum - Math.min(0, price), 0);
            // What is left behind the last row before this one.
            const before = sections?.findLast(({ row }) => rowIds.indexOf(row) < rowIds.indexOf(id));
            const budget = before?.left.median ?? (stats ? start : start + given / 2);
            for (const card of own) {
                if (budget > 0) card.share = card.price / budget;
                if (card.price > 0) card.isOutlier = outlier(card.price, asked.filter((other) => other !== card).map(({ price }) => price));
            }
            rows.push({ row: id, count: prices.length, sum: prices.reduce((a, b) => a + b, 0), least: prices.length ? Math.min(...prices) : 0, median: median(prices), most: Math.max(0, ...prices), gives, budget });
            given += gives;
        }
        const paid = cards.filter(({ price }) => price > 0), gifts = cards.filter(({ price }) => price < 0);
        return { id: point.id, isMoney: money.has(point.id), start, gives: -gifts.reduce((a, { price }) => a + price, 0), givers: gifts.length, costs: paid.reduce((a, { price }) => a + price, 0), takers: paid.length, rows };
    });
    return { points, cards: [...all.values()].flat() };
}
