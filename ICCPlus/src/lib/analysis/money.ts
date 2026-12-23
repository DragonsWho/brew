// Which point types are something to pay with.
type Obj = Record<string, any>;

/** On the point bar, from the start or once its card is taken ("Id Needed to Show"). */
export const isOnBar = (point: Obj) => !point.isNotShownPointBar || !!point.activatedId;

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
 *  Points that start at nothing and may fall below it are money only if the first row that names them gives some ("how hard shall it
 *  be?"): in other games players count what they have spent, or have agreed on a sum outside the game. */
export function moneyOf(project: Obj): Set<string> {
    const uses = new Map<string, { cost: number; gain: number; first: Obj; isGiven: boolean }>();
    for (const { item, row } of itemsOf(project)) for (const score of item.scores ?? []) {
        const value = priceOf(score);
        if (!value) continue;
        const use = uses.get(score.id) ?? { cost: 0, gain: 0, first: row, isGiven: value < 0 };
        if (value > 0) use.cost++;
        else use.gain++;
        if (value > 0 && use.first === row) use.isGiven = false;
        uses.set(score.id, use);
    }
    const money = new Set<string>();
    for (const point of project.pointTypes ?? []) {
        const { cost, gain, isGiven } = uses.get(point.id) ?? { cost: 0, gain: 0, isGiven: false }, start = Number(point.initValue ?? point.startingSum) || 0;
        if (!cost) continue;
        if (typeof point.editorIsBudget === 'boolean') { if (point.editorIsBudget) money.add(point.id); continue; }
        if (point.belowZeroNotAllowed || (start > 0 && cost >= gain / 2) || (start === 0 && isGiven && cost >= 5 && cost >= gain)) money.add(point.id);
    }
    return money;
}

/** Points only their author can tell about: they start at nothing, may fall below it, and enough cards cost some. */
export function unsurePoints(project: Obj): string[] {
    const costs = new Map<string, number>();
    for (const { item } of itemsOf(project)) for (const score of item.scores ?? []) if (priceOf(score) > 0) costs.set(score.id, (costs.get(score.id) ?? 0) + 1);
    return (project.pointTypes ?? []).filter((point: Obj) => !point.belowZeroNotAllowed && !point.editorMemory && typeof point.editorIsBudget !== 'boolean'
        && !(Number(point.initValue ?? point.startingSum) > 0) && (costs.get(point.id) ?? 0) >= 5).map((point: Obj) => point.id);
}
