// Which point types are something to pay with.
type Obj = Record<string, any>;

/** Every card and selectable addon that can be taken from its own row, with the row. */
export function* itemsOf(project: Obj): Generator<{ item: Obj; row: Obj; parent?: Obj }> {
    for (const row of project.rows ?? []) {
        if (row.isResultRow || row.isGroupRow) continue;
        for (const card of row.objects ?? []) {
            yield { item: card, row };
            for (const addon of card.addons ?? []) if (addon.isSelectable) yield { item: addon, row, parent: card };
        }
    }
}

/** How a score moves its points: more than zero is a price. What is rolled or counted has no fixed price. */
export function priceOf(score: Obj): number {
    if (score.isRandom || score.useExpression) return NaN;
    const value = Number(score.value);
    return Number.isFinite(value) ? value : 0;
}

/** Points a player keeps above zero: where the game says so, or where he starts with some and most cards that name them cost some.
 *  Points that start at nothing and may fall below it are money only if cards both give and cost them, mostly cost. */
export function moneyOf(project: Obj): Set<string> {
    const uses = new Map<string, { cost: number; gain: number }>();
    for (const { item } of itemsOf(project)) for (const score of item.scores ?? []) {
        const value = priceOf(score), use = uses.get(score.id) ?? { cost: 0, gain: 0 };
        if (value > 0) use.cost++;
        else if (value < 0) use.gain++;
        uses.set(score.id, use);
    }
    const money = new Set<string>();
    for (const point of project.pointTypes ?? []) {
        const { cost, gain } = uses.get(point.id) ?? { cost: 0, gain: 0 }, start = Number(point.initValue ?? point.startingSum) || 0;
        if (!cost) continue;
        if (point.belowZeroNotAllowed || (start > 0 && cost >= gain / 2) || (start === 0 && gain >= 2 && cost >= 5 && cost >= gain * 1.2)) money.add(point.id);
    }
    return money;
}
