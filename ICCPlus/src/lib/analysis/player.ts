// Takes the cards of a build as a player would. It clicks in the engine of this realm, so it runs in a worker (worker.ts) or in a test, never in the editor.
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
import { moneyOf } from './money';
import type { Followed, Pick, Refused } from './types';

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
type Card = { id: string; item: AnyChoice; row: Row; parent?: AnyChoice; /** It turns the page. */ isNext: boolean };
type Place = { row: Row; cards: Card[] };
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
    let places: Place[] = [], cards: Card[] = [], atRest = '';
    /** Everything that play changes and "clear" may leave changed. */
    const fingerprint = () => JSON.stringify([app.rows.map((row) => [row.id, row.allowedChoices, row.currentChoices]), app.pointTypes.map((point) => point.startingSum), app.words.map((word) => word.replaceText), app.variables.map((x) => x.isTrue), [...activatedMap.keys()]]);
    const isPlace = (row: Row) => !row.isResultRow && !row.isGroupRow && !row.isInfoRow;

    async function load() {
        clearTimers();
        Math.random = dice(1);
        await act(() => initializeApp(JSON.parse(text)));
        await act(() => cleanActivated());
        places = [];
        for (const row of app.rows) {
            if (!isPlace(row)) continue;
            const own: Card[] = [];
            const add = (item: AnyChoice, parent?: AnyChoice) => {
                if (item.isNotSelectable) return;
                own.push({ id: item.id, item, row, parent, isNext: false });
            };
            for (const card of row.objects) {
                add(card);
                for (const addon of card.addons ?? []) if (addon.isSelectable) add(addon, card);
            }
            if (own.length || row.isButtonRow) places.push({ row, cards: own });
        }
        cards = places.flatMap((place) => place.cards);
        // "Next": a free card, alone in its row, that something waits for. It turns the page, no build needs to name it.
        const waited = new Set([...app.rows, ...cards.map(({ item }) => item)].flatMap(({ requireds }) => [...namedBy(requireds)]));
        for (const { row, cards: [card, ...others] } of places) {
            if (!card || others.length || row.objects.length > 1 || card.item.scores.some((score) => score.value || score.isRandom || score.useExpression)) continue;
            card.isNext = waited.has(card.id) || !!card.item.isChangeVariables;
        }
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

    /** What keeps a player from taking a card (or once more of it). */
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
    async function use(item: AnyChoice, row: Row) {
        const before = item.multipleUseVariable, options = { linkedObjects: [] };
        await act(() => item.isSelectableMultiple ? selectedOneMore(item, row, options) : selectObject(item, row, options));
        const isTaken = item.isSelectableMultiple ? item.multipleUseVariable !== before : item.isActive;
        if (isTaken) await closeRows();
        return isTaken;
    }

    const result = (refused: Refused[]): Followed => ({ code: getSelectedObjectId(), taken: [...activatedMap.keys()].filter((id) => choiceMap.has(id)), refused, left: Object.fromEntries(app.pointTypes.map((point) => [point.id, round(point.startingSum)])) });
    /** The build of a player, loaded as the game itself loads it. Players go back and choose another way, and what they have taken stays: no walk from the
     *  beginning ends with the same cards. `refused`: what the rules would not let them have now. */
    async function reload(code: string): Promise<Followed> {
        await act(() => loadActivated(code));
        const refused: Refused[] = [];
        for (const id of new Set(code.split(',').filter(Boolean).map((entry) => entry.split('/')[0]))) {
            const item = choiceMap.get(id)?.choice;
            if (!item) { if (!app.rows.some((row) => row.id === id) && !variableMap.has(id)) refused.push({ id, how: 'gone' }); }
            else if (!checkRequirements(item.requireds)) refused.push({ id, how: 'needs', by: blame(item.requireds) });
            else if (!item.isActive) refused.push({ id, how: 'lost' });
        }
        for (const point of app.pointTypes) if (point.belowZeroNotAllowed && point.startingSum < 0) refused.push({ id: '', how: 'dear', point: point.id, price: 0, left: round(point.startingSum) });
        return result(refused);
    }
    /** Takes the cards of a build one by one as a player could, whatever order they are named in; tells which of them cannot be had, and why. */
    async function follow(picks: Pick[]): Promise<Followed> {
        Math.random = dice(1);
        const waiting = new Map(picks.map((pick) => [pick.id, pick])), refused = new Map<string, Refused>(), pressed = new Set<string>();
        /** The next page or the button of a row, the first that is there. A page may close behind the player, so only when nothing is left to do on it. */
        const goOn = async () => {
            for (const { row, cards } of places) {
                if (row.isButtonRow && !pressed.has(row.id) && checkRequirements(row.requireds)) {
                    pressed.add(row.id);
                    await press(row);
                    return true;
                }
                const next = cards.find(({ id, item, isNext }) => isNext && !pressed.has(id) && !item.isActive && !wallOf(item, row));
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
        return result(picks.flatMap(({ id }) => refused.get(id) ?? []));
    }

    async function clean(work: () => Promise<Followed>, lost: () => Refused[]): Promise<Followed> {
        try {
            const done = await work();
            await act(() => cleanActivated());
            if (fingerprint() !== atRest) await load();
            return done;
        } catch {
            await load();
            return { code: '', taken: [], refused: lost(), left: {} };
        }
    }
    return {
        follow: (picks: Pick[]) => clean(() => follow(picks), () => picks.map(({ id }) => ({ id, how: 'dead' }))),
        reload: (code: string) => clean(() => reload(code), () => [{ id: '', how: 'dead' }]),
    };
}
const round = (value: number) => Math.round(value * 100) / 100;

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
