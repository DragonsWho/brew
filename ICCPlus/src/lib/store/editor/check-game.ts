// What is worth a look before a game goes to its players: cards nobody can take, rules that name something deleted, empty cards.
import { t } from './words.svelte';
import { app, choiceMap, globalReqMap, groupMap, pointTypeMap, rowMap, variableMap } from '$core/store/state/app.svelte';
import { countsInRow } from '$core/store/engine/select';
import type { Choice, Requireds, Row } from '$core/store/types';
import { choiceName, rowName } from './labels';
import { idOf, modeOf } from './requirements';
import { unpriced } from './unpriced';

/** `id`: the card it is about, or the row. never, gone: something is broken. lost: a card does less than it says. */
export type Problem = { kind: 'never' | 'gone' | 'lost' | 'empty' | 'away'; id: string; name: string; text: string };

type Obj = Record<string, any>;
/** Every card and selectable addon that can be taken from its own row, with the row. */
function* itemsOf(project: Obj): Generator<{ item: Obj; row: Obj; parent?: Obj }> {
    for (const row of project.rows ?? []) {
        if (row.isResultRow || row.isGroupRow) continue;
        for (const card of row.objects ?? []) {
            yield { item: card, row };
            for (const addon of card.addons ?? []) if (addon.isSelectable) yield { item: addon, row, parent: card };
        }
    }
}

/** How a score moves its points: more than zero is a price. What is rolled or counted has no fixed price. */
function priceOf(score: Obj): number {
    if (score.isRandom || score.useExpression) return NaN;
    const value = Number(score.value);
    return Number.isFinite(value) ? value : 0;
}

const isPlain = (req: Requireds) => !req.requireds?.length;
/** Choices that must (or must not) be taken whatever else is. */
function certain(list: Requireds[] | undefined, isNeeded: boolean, seen = new Set<string>()): string[] {
    return (list ?? []).flatMap((req): string[] => {
        if (!isPlain(req)) return [];
        if (req.type === 'id') return !!req.required === isNeeded && choiceMap.has(idOf(req)) ? [idOf(req)] : [];
        if (req.type === 'or' && modeOf(req) === 'all') return certain(req.orRequireds, isNeeded, seen);
        if (req.type === 'or' && modeOf(req) === 'none') return certain(req.orRequireds, !isNeeded, seen);
        if (req.type === 'or' && req.orRequireds?.length === 1 && req.required) return certain(req.orRequireds, isNeeded, seen);
        if (req.type === 'gid' && req.required && !seen.has(req.reqId)) return certain(globalReqMap.get(req.reqId)?.requireds, isNeeded, new Set(seen).add(req.reqId));
        return [];
    });
}
/** What is not there counts as 0, and that is not enough. */
const isAboveZero = ({ required, operator, reqPoints, cmpType, more }: Requireds) => !!required && !cmpType && !more?.length && (operator === '1' ? Number(reqPoints) >= 0 : operator === '2' ? Number(reqPoints) > 0 : operator === '3' && Number(reqPoints) !== 0);
/** Why it can never be met: what it names is not in the game, or nobody can take it (`closed`). An empty place in "any of these" is no harm: old engines leave them there. */
function gone(req: Requireds, closed: Set<string>): string | undefined {
    const missing = (id: string | undefined, what: string) => id ? t('it needs “{}”, and there is no such {}', id, t(what)) : t('it has a requirement that names no {}', t(what));
    const lost = (ids: string[] | undefined, map: { has(id: string): boolean }) => ids?.find((id) => id && !map.has(id));
    switch (req.type) {
        case 'id': {
            const id = idOf(req);
            if (!req.required || variableMap.has(id)) return;
            return !choiceMap.has(id) ? missing(id, 'card') : closed.has(id) ? t('it needs “{}”, which nobody can take', choiceName(choiceMap.get(id)!.choice as Choice)) : undefined;
        }
        case 'choice': return !choiceMap.has(idOf(req)) && isAboveZero(req) ? missing(idOf(req), 'card') : undefined;
        case 'or': {
            const dead = (req.orRequireds ?? []).map((one) => gone(one, closed)).filter((why) => why !== undefined);
            return req.required && dead.length && req.orRequireds!.length - dead.length < Number(req.orNum ?? 1) ? dead[0] : undefined;
        }
        case 'points':
        case 'pointCompare': return !pointTypeMap.has(req.reqId) && isAboveZero(req) ? missing(req.reqId, 'kind of points') : undefined;
        case 'gid': return !globalReqMap.has(req.reqId) ? missing(req.reqId, 'shared requirement') : undefined;
        case 'selFromRows': { const id = lost(req.selRows, rowMap); return id && missing(id, 'row'); }
        case 'selFromGroups': { const id = lost(req.selGroups, groupMap); return id && missing(id, 'group'); }
    }
}
const deadIn = (list: Requireds[] | undefined, closed: Set<string>) => (list ?? []).filter((req) => !req.requireds?.length).map((req) => gone(req, closed)).find((why) => why !== undefined);

/** What an effect names and is not there. */
function lostIn(choice: Choice): string | undefined {
    const first = (ids: string[] | undefined, ...maps: { has(id: string): boolean }[]) => ids?.map((id) => id.split('/ON#')[0].trim()).find((id) => id && !maps.some((map) => map.has(id)));
    const list = (ids: string | undefined) => ids?.split(',');
    const say = (does: string, id: string | undefined, what: string) => id && t('{} “{}”, and there is no such {}', t(does), id, t(what));
    return (choice.activateOtherChoice && say('It takes', first(list(choice.activateThisChoice), choiceMap, groupMap, variableMap), 'card'))
        || (choice.deactivateOtherChoice && say('It drops', first(list(choice.deactivateThisChoice), choiceMap, groupMap, variableMap), 'card'))
        || (choice.addToAllowChoice && say('It allows more in', first(choice.idOfAllowChoice, rowMap), 'row'))
        || (choice.discountOther && (say('It makes cheaper', choice.isDisChoices ? first(choice.discountChoices, choiceMap) : first(choice.discountGroups, groupMap), choice.isDisChoices ? 'card' : 'group')))
        || undefined;
}

const tidy = (value: number) => String(Math.round(value * 100) / 100);
/** What can be said of the prices by adding up. */
function pricesOf() {
    const name = (id: string) => pointTypeMap.get(id)!.name.trim() || id;
    const most = new Map(app.pointTypes.map((point) => [point.id, Number(point.initValue ?? point.startingSum) || 0])); // all a player could ever have
    const isMoved = new Set<string>(); // by more than plain prices: nothing can be said of the most
    const plain = new Map<string, Map<string, number>>(); // card → points → its price, if no condition changes it
    for (const { item } of itemsOf(app)) {
        for (const score of item.scores ?? []) {
            const value = priceOf(score);
            if (Number.isNaN(value) || (value < 0 && (score.requireds?.length || item.isSelectableMultiple)) || (item.isSelectableMultiple && Number(item.numMultipleTimesMinus) < 0)) isMoved.add(score.id);
            else if (value < 0) most.set(score.id, (most.get(score.id) ?? 0) - value);
            if (value > 0 && !score.requireds?.length) {
                const own = plain.get(item.id) ?? plain.set(item.id, new Map()).get(item.id)!;
                own.set(score.id, (own.get(score.id) ?? 0) + value);
            }
        }
        for (const key of ['pointTypeToMultiply', 'pointTypeToDivide', 'pointTypeToSet']) for (const id of item[key] ?? []) isMoved.add(id);
        if (item.multipleScoreId) isMoved.add(item.multipleScoreId);
        if (item.discountOther) for (const { id } of app.pointTypes) isMoved.add(id);
    }
    for (const row of app.rows) if (row.pointTypeRandom) isMoved.add(row.pointTypeRandom);
    return {
        /** It asks for more points than there are. */
        wallOf(card: Choice): string | undefined {
            for (const [id, price] of plain.get(card.id) ?? []) if (pointTypeMap.get(id)?.belowZeroNotAllowed && !isMoved.has(id) && price > most.get(id)!) {
                return t('Nobody can pay for it: it costs {} {}, and with every card that gives some there are {}', tidy(price), name(id), tidy(most.get(id)!));
            }
            for (const req of card.requireds ?? []) if (req.type === 'points' && req.required && !req.requireds?.length && !req.more?.length && !req.cmpType && ['1', '2', '3'].includes(req.operator!) && pointTypeMap.has(req.reqId) && !isMoved.has(req.reqId)) {
                const asked = Number(req.reqPoints), have = most.get(req.reqId)!;
                if (have < asked || (req.operator === '1' && have === asked)) return t('Nobody can take it: it needs {} {}, and with every card that gives some there are {}', req.operator === '1' ? t('more than {}', tidy(asked)) : tidy(asked), name(req.reqId), tidy(have));
            }
        },
    };
}

export function checkGame(): Problem[] {
    const problems: Problem[] = [];
    const cards = app.rows.flatMap((row) => row.isResultRow || row.isGroupRow ? [] : row.objects);
    // What an effect takes needs no click, and a row may be given more room.
    const given = new Set<string>(), roomier = new Set<string>();
    for (const choice of cards) for (const item of [choice, ...choice.addons ?? []] as Choice[]) {
        if (item.isActive || item.isAutoActive) given.add(item.id);
        for (const id of `${item.activateThisChoice ?? ''}`.split(',').map((x) => x.split('/ON#')[0])) for (const one of groupMap.get(id)?.elements ?? [id]) given.add(one);
        if (item.addToAllowChoice) for (const id of item.idOfAllowChoice ?? []) roomier.add(id);
    }
    // The list of all cards may be a moment behind the rows: after an undo, say.
    const places = new Map(app.rows.flatMap((row) => row.isResultRow || row.isGroupRow ? [] : row.objects.map((choice) => [choice.id, { choice, row }] as const)));
    const placeOf = (id: string) => (places.get(id) ?? choiceMap.get(id))!;
    const asks = (id: string) => [...placeOf(id).choice.requireds ?? [], ...placeOf(id).row.requireds ?? []];
    const needs = new Map<string, string[]>(), bans = new Map<string, string[]>();
    const needsOf = (id: string) => needs.get(id) ?? needs.set(id, certain(asks(id), true)).get(id)!;
    const bansOf = (id: string) => bans.get(id) ?? bans.set(id, certain(asks(id), false)).get(id)!;
    const name = (id: string) => `“${choiceName(placeOf(id).choice as Choice)}”`;

    function never(choice: Choice): string | undefined {
        if (choice.isNotSelectable || given.has(choice.id)) return;
        const all = new Set<string>(), queue = [choice.id];
        for (let id; (id = queue.pop()); ) for (const next of needsOf(id)) {
            if (next === choice.id) return id === choice.id ? t('It needs itself') : t('It needs {}, which needs this card', name(id));
            if (all.has(next) || given.has(next)) continue;
            all.add(next);
            queue.push(next);
        }
        // Only of the card itself: what another one forbids was asked when that one was taken. "Not itself" is how a button hides after a click.
        for (const ban of bansOf(choice.id)) if (ban !== choice.id && needsOf(choice.id).includes(ban)) return t('It needs {} and forbids it', name(ban));
        // Two at once from a row that lets the player have fewer.
        const rows = new Map<Row, number>();
        for (const id of new Set(needsOf(choice.id))) if (!given.has(id) && countsInRow(placeOf(id).choice)) rows.set(placeOf(id).row, (rows.get(placeOf(id).row) ?? 0) + 1);
        for (const [home, count] of rows) if (home.allowedChoices > 0 && count > home.allowedChoices && !roomier.has(home.id)) {
            return t('It needs {} from “{}”, where only {} can be taken', count, rowName(home), home.allowedChoices);
        }
    }

    // One closed card closes those that need it, and a closed section all its cards: go round until nothing is added.
    const closed = new Set<string>(), hidden = new Set<Row>(), price = pricesOf();
    const close = (card: Choice) => { for (const { id } of [card, ...card.addons ?? []]) if (!given.has(id)) closed.add(id); };
    for (const row of app.rows) if (!row.isButtonRow) for (const card of row.objects) if (card.isNotSelectable && !given.has(card.id) && placeOf(card.id)?.choice === card) close(card);
    for (let isMore = true; isMore;) {
        isMore = false;
        for (const row of app.rows) {
            const dead = !hidden.has(row) && deadIn(row.requireds, closed);
            if (!dead) continue;
            hidden.add(row);
            isMore = true;
            problems.push({ kind: 'gone', id: row.id, name: rowName(row), text: t('Players never see this section: {}', dead) });
            for (const card of row.objects) if (placeOf(card.id)?.choice === card) close(card);
        }
        for (const card of cards) {
            if (closed.has(card.id) || given.has(card.id)) continue;
            const dead = deadIn(card.requireds, closed), text = dead ? t('Nobody can take it: {}', dead) : never(card) ?? price.wallOf(card);
            if (!text) continue;
            close(card);
            isMore = true;
            problems.push({ kind: dead ? 'gone' : 'never', id: card.id, name: choiceName(card), text });
        }
    }
    for (const choice of cards) {
        const about = { id: choice.id, name: choiceName(choice) };
        for (const score of closed.has(choice.id) ? [] : choice.scores ?? []) {
            const why = deadIn(score.requireds, closed) ?? (score.id && !pointTypeMap.has(score.id) ? `there are no points “${score.id}”` : undefined);
            if (why) { problems.push({ kind: 'gone', ...about, text: t('One of its prices never counts: {}', why) }); break; }
        }
        const lost = lostIn(choice);
        if (lost) problems.push({ kind: 'lost', ...about, text: lost });
        const free = unpriced(choice);
        if (free.length) problems.push({ kind: 'lost', ...about, text: t('Its sale finds no price on {}', free.join(', ')) });
        if (choice.cleanACtivatedOnSelect && !choice.notDeselectedByClean && !choice.isNotSelectable && (choice.scores?.some((score) => score.value) || cards.some((one) => needsOf(one.id).includes(choice.id)))) {
            problems.push({ kind: 'never', ...about, text: t('It never stays taken: it clears everything, itself too. What needs it stays closed, its points are put back') });
        }
        if (!choice.isNotSelectable && !choice.image && !`${choice.title}${choice.text}`.replace(/<[^>]*>|&nbsp;|\s/g, '') && !choice.addons?.length) problems.push({ kind: 'empty', ...about, text: t('Empty') });
        if (/^https?:/.test(choice.image)) problems.push({ kind: 'away', ...about, text: t('Its picture is on another site') });
    }
    // Spacers and linked pictures come in dozens: one line for all of them.
    for (const kind of ['empty', 'away'] as const) {
        const [first, ...rest] = problems.filter((problem) => problem.kind === kind);
        if (!rest.length) continue;
        first.text += `, and ${rest.length} more like it`;
        problems.splice(0, problems.length, ...problems.filter((problem) => !rest.includes(problem)));
    }
    return problems;
}
/** For the author's AI. */
export const checkNotes = () => checkGame().filter(({ kind }) => kind !== 'empty' && kind !== 'away').slice(0, 60).map(({ name, text }) => `“${name}”: ${text}`);
