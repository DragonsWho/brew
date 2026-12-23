// The players themselves: they click in the engine of this realm, so this runs in a worker (worker.ts) or in a test, never in the editor.
import { activatedMap, app, choiceMap, globalReqMap, pointTypeMap, variableMap } from '$core/store/state/app.svelte';
import { imgDialog, wordDialog } from '$core/store/state/ui.svelte';
import { initializeApp } from '$core/store/format/load';
import { cleanActivated } from '$core/store/engine/activation';
import { loadActivated } from '$core/store/engine/load-build';
import { checkPoints } from '$core/store/engine/points';
import { checkReq, checkRequirements } from '$core/store/engine/requirements';
import { countsInRow, deselectObject, selectObject, selectedOneLess, selectedOneMore } from '$core/store/engine/select';
import { playSet } from '$core/store/engine/play-state';
import { getSelectedObjectId } from '$core/store/text/labels';
import type { AnyChoice } from '$core/store/engine/targets';
import type { Requireds, Row } from '$core/store/types';
import { clearTimers, finish } from './clock';
import { itemsOf, moneyOf, priceOf } from './money';
import { count, END, type CardTally, type PointTally, type RowTally, type Tally } from './tally';
import type { Followed, Pick, Refused, Style } from './types';

/** The same numbers for the same seed (mulberry32). */
export function dice(seed: number) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** The seed of one play of many. */
export const seedOf = (seed: number, run: number) => (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) + Math.imul(run + 1, 0xc2b2ae35)) >>> 0;

type Card = {
    id: string; item: AnyChoice; row: Row; parent?: AnyChoice; tally: CardTally; links: Set<string>;
    /** How surely it is pressed because it opens a page: 1 for "Next". */ door: number;
    // Of this play.
    isSeen: boolean; isOpen: boolean; isDear: boolean; isGiven: boolean; by: string[]; clicks: number; dead: number;
};
type Place = { row: Row; cards: Card[]; tally: RowTally; isReached: boolean; wasSingle: boolean };
type Price = { point: string; cost: number };

const LOOKUPS = 5_000_000; // a click that looks up more cards than this never ends

let lookups = 0;
for (const map of [choiceMap, activatedMap] as Map<string, unknown>[]) {
    const get = map.get;
    map.get = function (key: string) {
        if (++lookups > LOOKUPS) throw new Error('endless');
        return get.call(this, key);
    };
}

/** Loads the project into the engine of this realm. */
export async function openGame(project: any) {
    const answer = () => {
        if (wordDialog.currentDialog !== 'none') wordDialog.cFunc?.({ detail: { action: 'accept' } }, 'Name');
        if (imgDialog.currentDialog !== 'none') {
            imgDialog.cFunc?.({ detail: { action: 'cancel' } });
            imgDialog.currentDialog = 'none';
        }
    };
    const act = async (task: () => Promise<unknown>) => {
        lookups = 0;
        const isDone = await finish(task(), answer);
        answer();
        if (!isDone) throw new Error('endless');
    };

    const text = JSON.stringify(project), money = moneyOf(project);
    let places: Place[] = [], cards: Card[] = [], byId = new Map<string, Card>(), start: Map<string, number>, atRest = '';
    /** Everything that play changes and "clear" may leave changed. */
    const fingerprint = () => JSON.stringify([app.rows.map((row) => [row.id, row.allowedChoices, row.currentChoices]), app.pointTypes.map((point) => point.startingSum), app.words.map((word) => word.replaceText), app.variables.map((x) => x.isTrue), [...activatedMap.keys()]]);
    const isPlace = (row: Row) => !row.isResultRow && !row.isGroupRow && !row.isInfoRow;

    const tally: Tally = { order: [], runs: {}, broken: 0, cards: [], rows: [], points: [], plays: new Map() };
    async function load() {
        clearTimers();
        Math.random = dice(1);
        await act(() => initializeApp(JSON.parse(text)));
        await act(() => cleanActivated());
        const isFirst = !tally.rows.length;
        places = [];
        byId = new Map();
        const cardTallies = new Map(tally.cards.map((card) => [card.id, card])), rowTallies = new Map(tally.rows.map((row) => [row.id, row]));
        const groups = new Map<string, string[]>(), cheats = cheatsOf(project);
        for (const group of app.groups) for (const id of group.elements) groups.set(id, [...groups.get(id) ?? [], group.id]);
        for (const row of app.rows) {
            if (!isPlace(row)) continue;
            const own: Card[] = [];
            const add = (item: AnyChoice, parent?: AnyChoice) => {
                // One that clears the whole build is a button to begin anew, nothing a player takes on the way.
                if (item.isNotSelectable || cheats.has(item.id) || (item.cleanACtivatedOnSelect && !item.notDeselectedByClean)) return;
                const known = cardTallies.get(item.id) ?? { id: item.id, row: row.id, ...(parent && { parent: parent.id }), there: 0, open: 0, dear: 0, closed: 0, given: 0, taken: 0, clicks: 0, dead: 0, by: new Map(), short: new Map() };
                if (isFirst) tally.cards.push(known);
                own.push({ id: item.id, item, row, parent, tally: known, links: new Set(groups.get(item.id)), door: 0, isSeen: false, isOpen: false, isDear: false, isGiven: false, by: [], clicks: 0, dead: 0 });
            };
            for (const card of row.objects) {
                add(card);
                for (const addon of card.addons ?? []) if (addon.isSelectable) add(addon, card);
            }
            if (!own.length && !row.isButtonRow) continue;
            const known = rowTallies.get(row.id) ?? { id: row.id, there: 0, none: 0, shut: 0, full: 0, single: 0, taken: new Map() };
            if (isFirst && own.length) tally.rows.push(known);
            if (isFirst) tally.order.push(row.id);
            places.push({ row, cards: own, tally: known, isReached: false, wasSingle: false });
        }
        cards = places.flatMap((place) => place.cards);
        for (const card of cards) byId.set(card.id, card);
        for (const card of cards) for (const id of namedBy(card.item.requireds)) {
            card.links.add(id);
            byId.get(id)?.links.add(card.id);
        }
        // A free card a row waits for turns the page; a player reads on. Alone in its row it is a button: whatever waits for it, it is pressed.
        const rowsWait = new Set(app.rows.flatMap((row) => [...namedBy(row.requireds)])), cardsWait = new Set(cards.flatMap(({ item }) => [...namedBy(item.requireds)]));
        for (const place of places) for (const card of place.cards) {
            if (card.parent || card.item.scores.some((score) => score.value || score.isRandom || score.useExpression)) continue;
            const isAlone = place.cards.length === 1 && place.row.objects.length === 1;
            if (isAlone && (rowsWait.has(card.id) || cardsWait.has(card.id) || card.item.isChangeVariables)) card.door = 1;
            else if (rowsWait.has(card.id)) card.door = .9;
        }
        start = new Map(app.pointTypes.map((point) => [point.id, point.startingSum]));
        if (isFirst) tally.points = app.pointTypes.map((point): PointTally => ({ id: point.id, isMoney: money.has(point.id), start: point.startingSum, places: new Map(), gained: new Map(), spent: new Map(), short: 0, untouched: 0 }));
        atRest = fingerprint();
    }
    await load();

    const sumOf = (id: string) => pointTypeMap.get(id)!.startingSum;
    /** What the card takes (more than zero) or gives now, as it would say on it. */
    function pricesOf(item: AnyChoice): Price[] {
        const sums = new Map<string, number>();
        for (const score of item.scores) {
            const point = pointTypeMap.get(score.id);
            if (!point || !checkRequirements(score.requireds)) continue;
            let cost = score.discountIsOn && score.appliedDiscount && score.discountScore !== undefined ? score.discountScore : score.value;
            if (score.multiplyByTimes) cost *= Math.abs(item.multipleUseVariable) + 1;
            sums.set(score.id, (sums.get(score.id) ?? 0) + (point.allowFloat ? cost : Math.floor(cost)));
        }
        return [...sums].map(([point, cost]) => ({ point, cost }));
    }
    /** The points that do not reach. The engine is asked where a price is rolled or counted. */
    function shortOf(item: AnyChoice, prices: Price[]): Price | undefined {
        for (const price of prices) {
            // "Needs at least 0 of these points": asked again when it is paid, and then the engine takes the card back.
            const floor = price.cost > 0 && item.requireds.find((req) => req.type === 'points' && req.reqId === price.point && ['1', '2'].includes(req.operator!));
            if (floor) {
                pointTypeMap.get(price.point)!.startingSum -= price.cost;
                const isMet = checkReq(floor);
                pointTypeMap.get(price.point)!.startingSum += price.cost;
                if (!isMet) return price;
            }
            const left = sumOf(price.point) - price.cost;
            if (left < 0 && (pointTypeMap.get(price.point)!.belowZeroNotAllowed || (price.cost > 0 && money.has(price.point)))) return price;
        }
        if (item.scores.some((score) => score.useExpression || score.isRandom) && !checkPoints(item, true)) return prices[0];
    }

    /** "Deselect when the requirements are not met" of a row is done by the page, not by the engine (ViewRow). */
    async function closeRows() {
        for (const { row, cards } of places) {
            if (!row.deselectChoices || !cards.some((card) => card.item.isActive) || checkRequirements(row.requireds)) continue;
            const options = { linkedObjects: [], isOverImg: true, isOverDlg: true };
            for (const { item } of cards) for (let i = item.isSelectableMultiple ? Math.abs(item.multipleUseVariable) : 1; i-- > 0 && item.isActive;) {
                await act(() => item.isSelectableMultiple ? selectedOneLess(item, row, options) : deselectObject(item, row, options));
            }
        }
    }
    /** The button of a row: draws cards, rolls points or turns something on. As ViewRow does it. */
    async function press(row: Row) {
        if (!row.isButtonRow || (row.onlyIfNoChoices && row.currentChoices)) return;
        if (row.btnPointAddon && row.buttonTypeRadio === 'sumaddon') {
            const point = pointTypeMap.get(row.pointTypeRandom!);
            const roll = Math.floor(Math.random() * ((row.randomMax || 0) - (row.randomMin || 0)) + (row.randomMin || 0));
            if (!point || (point.belowZeroNotAllowed && point.startingSum + roll < 0)) return;
            point.startingSum += roll;
            activatedMap.set(row.id, { multiple: 0, isRowButton: true, rndPoint: point.id, pointNum: roll });
        } else if (row.buttonRandom) {
            for (let i = 0; i < Math.min(row.buttonRandomNumber ?? 0, 50); i++) {
                const list = row.objects.filter((card) => checkRequirements(card.requireds) && (!card.isNotSelectable || row.allowActivateUnselectable) && !card.isActive);
                let at = Math.random() * list.reduce((sum, card) => sum + (row.isWeightedRandom && card.randomWeight || 100), 0);
                const drawn = list.find((card) => (at -= row.isWeightedRandom && card.randomWeight || 100) < 0);
                if (!drawn) break;
                await act(() => (drawn.isSelectableMultiple ? selectedOneMore : selectObject)(drawn, row, { linkedObjects: [] }));
            }
        } else {
            const variable = variableMap.get(row.buttonId!);
            if (!variable || activatedMap.has(variable.id)) return;
            playSet('variables', variable, 'isTrue', true);
            activatedMap.set(variable.id, { multiple: 0, isVariable: true });
        }
        await closeRows();
    }

    /** One play; `code`: what is taken when it begins. */
    async function play(run: number, style: Style, seed: number, code = '') {
        const rnd = dice(seed), chance = (share: number) => rnd() < share;
        Math.random = dice(seed + 77);
        for (const place of places) place.isReached = place.wasSingle = false;
        for (const card of cards) {
            card.isSeen = card.isOpen = card.isDear = card.isGiven = false;
            card.by = [];
            card.clicks = card.dead = 0;
        }
        if (code) await act(() => loadActivated(code));
        const appetite = .15 + rnd() * .45, short = new Set<string>();
        const sums = code ? new Map(app.pointTypes.map((point) => [point.id, point.startingSum])) : new Map(start), gained = new Map<string, number>(), spent = new Map<string, number>();
        const settle = () => {
            for (const point of app.pointTypes) {
                const change = point.startingSum - (sums.get(point.id) ?? 0);
                if (change > 0) count(gained, point.id, change);
                else if (change < 0) count(spent, point.id, -change);
                sums.set(point.id, point.startingSum);
            }
        };
        const shorts = new Map<Card, { price: Price; left: number }>();
        const taken = new Set<string>(), stops: { row: string; left: number[] }[] = [];

        async function click(card: Card) {
            const { item, row } = card, options = { linkedObjects: [] }, before = item.multipleUseVariable, was = fingerprint();
            await act(() => item.isSelectableMultiple ? selectedOneMore(item, row, options) : selectObject(item, row, options));
            const isTaken = item.isSelectableMultiple ? item.multipleUseVariable !== before : item.isActive;
            if (isTaken) {
                taken.add(card.id);
                await closeRows();
            }
            card.clicks++;
            if (!isTaken && fingerprint() === was) card.dead++;
            settle();
            return isTaken;
        }
        /** Cards of the row the player could take now, with their prices. Notes what the others lack. */
        function offers(place: Place): { card: Card; prices: Price[] }[] {
            const { row } = place, list: { card: Card; prices: Price[] }[] = [];
            const isFull = row.allowedChoices > 0 && row.currentChoices >= row.allowedChoices;
            for (const card of place.cards) {
                const { item } = card;
                if (item.isActive && !card.isOpen && !card.isSeen) card.isGiven = true;
                if (card.parent && !card.parent.isActive) continue;
                card.isSeen = true;
                if (item.isActive) continue; // more of a card with a counter is asked when it is taken
                if (!checkRequirements(item.requireds)) {
                    if (!card.isOpen && !card.isDear && !card.by.length) card.by = blame(item.requireds);
                    continue;
                }
                const prices = pricesOf(item), price = shortOf(item, prices);
                if (price) {
                    if (!card.isOpen && !card.isDear) shorts.set(card, { price, left: sumOf(price.point) });
                    card.isDear = true;
                    short.add(price.point);
                    continue;
                }
                if (isFull && countsInRow(item)) {
                    if (!card.isOpen && !card.isDear && !card.by.length) card.by = [`-${row.id}`];
                    continue;
                }
                card.isOpen = true;
                list.push({ card, prices });
            }
            return list;
        }
        const costOf = (prices: Price[]) => prices.reduce((sum, { point, cost }) => sum + (money.has(point) ? cost : 0), 0);
        const isGift = (prices: Price[]) => costOf(prices) < 0;
        /** A small part of what the player has. */
        const isCheap = (prices: Price[]) => prices.every(({ point, cost }) => cost <= 0 || !money.has(point) || cost <= sumOf(point) / 6);
        const fit = (card: Card) => 1 + 6 * [...card.links].filter((id) => taken.has(id) || themes.has(id)).length;
        const themes = new Set<string>();

        function pick(list: { card: Card; prices: Price[] }[]) {
            if (style === 'dear') return list.reduce((best, one) => costOf(one.prices) + rnd() * .5 > costOf(best.prices) ? one : best);
            if (style !== 'theme') return list[Math.floor(rnd() * list.length)];
            const weights = list.map(({ card }) => fit(card));
            let at = rnd() * weights.reduce((a, b) => a + b, 0);
            return list[weights.findIndex((weight) => (at -= weight) < 0)] ?? list.at(-1)!;
        }
        /** How gladly it takes one card of a row that lets it take many. */
        function wish({ card, prices }: { card: Card; prices: Price[] }) {
            switch (style) {
                case 'spender': return .95;
                case 'saver': return isCheap(prices) ? .2 : .03;
                case 'dear': return costOf(prices) > 0 ? .6 : .2;
                case 'drawbacks': return .9;
                case 'theme': return Math.min(.9, appetite * (fit(card) > 1 ? 2 : .6));
                default: return appetite;
            }
        }

        async function visit(place: Place, isLate: boolean, onlyGifts = false) {
            const { row } = place;
            if (!checkRequirements(row.requireds)) return;
            const isFirst = !place.isReached;
            if (!onlyGifts) {
                place.isReached = true;
                if (isFirst) {
                    await press(row);
                    settle();
                }
            }
            const asked = new Set<Card>();
            // Cards that were open when the player was here before have been thought of already; who wants to spend looks again.
            if (isLate && !isFirst && style !== 'spender') for (const card of place.cards) if (card.isOpen) asked.add(card);
            for (let isAnew = isFirst; ;) {
                let list = offers(place);
                if (isAnew && !onlyGifts) {
                    place.wasSingle = list.length === 1 && place.cards.filter((card) => !card.parent).length > 1;
                    isAnew = false;
                }
                list = list.filter(({ card, prices }) => !asked.has(card) && (!onlyGifts || isGift(prices)));
                if (!list.length) break;
                const one = pick(list), { card } = one;
                asked.add(card);
                // One of few is a question the author asks: nearly everybody answers it.
                const isQuestion = row.allowedChoices > 0 && row.allowedChoices <= 3 && countsInRow(card.item) && !isGift(one.prices);
                if (!chance(Math.max(card.door, isQuestion ? (style === 'saver' && !isCheap(one.prices) ? .3 : .9) : wish(one)))) continue;
                if (!await click(card)) continue;
                if (!card.item.isSelectableMultiple) continue;
                const most = card.item.isMultipleUseVariable ? Math.min(50, card.item.numMultipleTimesPluss ?? 1) : 5;
                for (let n = 1; n < most && chance(style === 'spender' ? .9 : style === 'saver' ? .15 : .6); n++) {
                    if (!checkRequirements(card.item.requireds) || shortOf(card.item, pricesOf(card.item)) || !await click(card)) break;
                }
            }
            if (!isLate && !onlyGifts) stops.push({ row: row.id, left: tally.points.map((point) => round(sumOf(point.id))) });
        }

        if (style === 'theme') for (let i = 0; i < 2 && cards.length; i++) {
            const { id, links } = cards[Math.floor(rnd() * cards.length)];
            themes.add(id);
            for (const link of links) themes.add(link);
        }
        if (style === 'drawbacks') for (const place of places) await visit(place, false, true);
        for (const place of places) await visit(place, false);
        for (const place of places) await visit(place, true);

        // Only now: a play that breaks off counts for nothing.
        for (const { tally: row, ...place } of places) {
            if (!place.isReached || !place.cards.length) continue;
            const n = place.cards.filter((card) => card.item.isActive).length, { allowedChoices, currentChoices } = place.row;
            row.there++;
            if (!n) row.none++;
            if (!n && !place.cards.some((card) => card.isOpen)) row.shut++;
            if (allowedChoices > 0 && currentChoices >= allowedChoices) row.full++;
            if (place.wasSingle) row.single++;
            count(row.taken, n);
        }
        for (const card of cards) {
            const { tally: to } = card;
            if (card.item.isActive) to.taken++;
            if (!card.isSeen) continue;
            to.there++;
            to.clicks += card.clicks;
            to.dead += card.dead;
            if (card.isOpen) to.open++;
            else if (card.isGiven || card.item.isActive) to.given++;
            else if (card.isDear) {
                to.dear++;
                to.shutIn ??= run;
                const { price, left } = shorts.get(card)!;
                const at = to.short.get(price.point) ?? { price: new Map(), left: new Map(), n: 0 };
                to.short.set(price.point, at);
                at.n++;
                count(at.price, round(price.cost));
                count(at.left, round(left));
            } else {
                to.closed++;
                to.shutIn ??= run;
                for (const key of new Set(card.by)) count(to.by, key);
            }
        }
        stops.push({ row: END, left: tally.points.map((point) => round(sumOf(point.id))) });
        for (const [i, point] of tally.points.entries()) {
            for (const { row, left } of stops) {
                const at = point.places.get(row) ?? { n: 0, styles: {} };
                point.places.set(row, at);
                at.n++;
                count(at.styles[style] ??= new Map(), left[i]);
            }
            const at = point.isMoney && point.start > 0 ? stops.findIndex(({ left }) => left[i] <= 0) : -1;
            if (at >= 0 && !(point.goneIn && point.goneIn.at <= at)) point.goneIn = { run, at };
            count(point.gained, round(gained.get(point.id) ?? 0));
            count(point.spent, round(spent.get(point.id) ?? 0));
            if (short.has(point.id)) point.short++;
            if (!gained.has(point.id) && !spent.has(point.id)) point.untouched++;
        }
        tally.runs[style] = (tally.runs[style] ?? 0) + 1;
        tally.plays.set(run, { style, seed, code: getSelectedObjectId(), size: cards.filter((card) => card.item.isActive).length });
    }

    /** Takes the cards of a build one by one as a player could, whatever order they are named in; tells which of them cannot be had, and why. */
    async function follow(picks: Pick[]): Promise<Followed> {
        Math.random = dice(1);
        const waiting = new Map(picks.map((pick) => [pick.id, pick])), refused = new Map<string, Refused>(), pressed = new Set<string>();
        const use = async (item: AnyChoice, row: Row) => {
            const before = item.multipleUseVariable, options = { linkedObjects: [] };
            await act(() => item.isSelectableMultiple ? selectedOneMore(item, row, options) : selectObject(item, row, options));
            const isTaken = item.isSelectableMultiple ? item.multipleUseVariable !== before : item.isActive;
            if (isTaken) await closeRows();
            return isTaken;
        };
        function wallOf(item: AnyChoice, row: Row): Omit<Refused, 'id'> | undefined {
            if (!checkRequirements(row.requireds)) return { how: 'row', by: blame(row.requireds) };
            if (item.isNotSelectable || row.isInfoRow) return { how: 'hand' };
            const parent = item.parentId ? choiceMap.get(item.parentId)?.choice : undefined;
            if (parent && !parent.isActive) return { how: 'needs', by: [`+${parent.id}`] };
            if (!checkRequirements(item.requireds)) return { how: 'needs', by: blame(item.requireds) };
            if (row.allowedChoices > 0 && row.currentChoices >= row.allowedChoices && countsInRow(item) && !item.isActive) return { how: 'full' };
            const price = shortOf(item, pricesOf(item));
            if (price) return { how: 'dear', point: price.point, price: round(price.cost), left: round(sumOf(price.point)) };
        }
        /** The next page or the button of a row, the first that is there. A page may close behind the player, so only when nothing is left to do on it. */
        const goOn = async () => {
            for (const { row, cards } of places) {
                if (row.isButtonRow && !pressed.has(row.id) && checkRequirements(row.requireds)) {
                    pressed.add(row.id);
                    await press(row);
                    return true;
                }
                const next = cards.find(({ id, item, door }) => door === 1 && !pressed.has(id) && !item.isActive && !wallOf(item, row));
                if (!next) continue;
                pressed.add(next.id);
                await use(next.item, row);
                return true;
            }
            return false;
        };
        for (let isMoving = true; isMoving;) {
            isMoving = false;
            for (const [id, { uses }] of waiting) {
                const place = choiceMap.get(id);
                if (!place) { refused.set(id, { id, how: 'gone' }); waiting.delete(id); continue; }
                const { choice: item, row } = place, isDone = () => item.isSelectableMultiple ? item.multipleUseVariable >= uses : item.isActive;
                while (!isDone()) {
                    const wall = wallOf(item, row);
                    // Its page is closed by now: what was wrong while it was open says more.
                    if (wall) {
                        const known = refused.get(id);
                        if (!known || wall.how !== 'row' || (known.how === 'row' && wall.by!.length < known.by!.length)) refused.set(id, { id, ...wall });
                        break;
                    }
                    if (!await use(item, row)) { refused.set(id, { id, how: 'dead' }); break; }
                    isMoving = true;
                }
                if (isDone()) { waiting.delete(id); refused.delete(id); }
            }
            isMoving ||= await goOn();
        }
        // Another card has taken it away again.
        for (const { id } of picks) if (!refused.has(id) && !choiceMap.get(id)!.choice.isActive) refused.set(id, { id, how: 'lost' });
        return { code: getSelectedObjectId(), taken: [...activatedMap.keys()].filter((id) => choiceMap.has(id)), refused: picks.flatMap(({ id }) => refused.get(id) ?? []), left: Object.fromEntries(app.pointTypes.map((point) => [point.id, round(point.startingSum)])) };
    }

    return {
        tally,
        async follow(picks: Pick[]): Promise<Followed> {
            try {
                const done = await follow(picks);
                await act(() => cleanActivated());
                if (fingerprint() !== atRest) await load();
                return done;
            } catch {
                await load();
                return { code: '', taken: [], refused: picks.map(({ id }) => ({ id, how: 'dead' })), left: {} };
            }
        },
        /** The code of a play that goes on from `code`. */
        async playOn(code: string, style: Style, seed: number) {
            await play(0, style, seed, code);
            return getSelectedObjectId();
        },
        async play(run: number, style: Style, seed: number) {
            try {
                await play(run, style, seedOf(seed, run));
                await act(() => cleanActivated());
                if (fingerprint() !== atRest) await load();
            } catch {
                tally.broken++;
                await load();
            }
        },
    };
}
const round = (value: number) => Math.round(value * 100) / 100;

/** "Sandbox mode, +1000": gives five times what the next card gives and twice the start. A way around the game, not a card of it. */
function cheatsOf(project: any): Set<string> {
    const gifts = new Map<string, { id: string; value: number }[]>();
    for (const { item } of itemsOf(project)) for (const score of item.scores ?? []) if (priceOf(score) < 0) gifts.set(score.id, [...gifts.get(score.id) ?? [], { id: item.id, value: -priceOf(score) }]);
    const found = new Set<string>();
    for (const [id, list] of gifts) {
        const point = project.pointTypes?.find((one: any) => one.id === id), begin = Number(point?.initValue ?? point?.startingSum) || 0, [most, ...others] = list.sort((a, b) => b.value - a.value);
        if (begin > 0 && others.length >= 3 && most.value >= others[0].value * 5 && most.value >= begin * 2) found.add(most.id);
    }
    return found;
}

/** What an unmet list of requirements lacks: "+id" is needed, "-id" is in the way. */
function blame(list: Requireds[], depth = 0): string[] {
    const out: string[] = [];
    for (const req of list ?? []) {
        if (!(req.requireds ?? []).every((when) => checkReq(when)) || checkReq(req)) continue;
        const sign = req.required ? '+' : '-';
        switch (req.type) {
            case 'id': out.push(sign + req.reqId.split('/ON#')[0]); break;
            case 'or':
                if (req.required) out.push(...(req.orRequireds ?? []).flatMap((one) => blame([one], depth + 1)));
                else out.push(...(req.orRequireds ?? []).filter((one) => checkReq(one)).flatMap((one) => one.type === 'id' ? [`${one.required ? '-' : '+'}${one.reqId.split('/ON#')[0]}`] : []));
                break;
            case 'gid':
                if (req.required && depth < 5 && globalReqMap.has(req.reqId)) out.push(...blame(globalReqMap.get(req.reqId)!.requireds, depth + 1));
                else out.push(sign + req.reqId);
                break;
            case 'points': case 'pointCompare': case 'choice': out.push(`+${req.reqId}`); break;
            case 'selFromRows': out.push(`+${req.selRows?.[0] ?? ''}`); break;
            case 'selFromGroups': out.push(`+${req.selGroups?.[0] ?? ''}`); break;
            default: out.push('+');
        }
    }
    return out;
}
/** Cards that a list of requirements wants to be taken. */
function namedBy(list: Requireds[] | undefined, out = new Set<string>()): Set<string> {
    for (const req of list ?? []) {
        if (req.type === 'id' && req.required) out.add(req.reqId.split('/ON#')[0]);
        if (req.type === 'or' && req.required) namedBy(req.orRequireds, out);
    }
    return out;
}
