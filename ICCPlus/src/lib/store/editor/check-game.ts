// What is worth a look before a game goes to its players: cards nobody can take, rules that name something deleted, empty cards.
import { app, choiceMap, globalReqMap, groupMap, pointTypeMap, rowMap, variableMap } from '$core/store/state/app.svelte';
import { countsInRow } from '$core/store/engine/select';
import type { Choice, Requireds, Row } from '$core/store/types';
import { choiceName, rowName } from './labels';
import { idOf, modeOf } from './requirements';

/** `id`: the card it is about, or the row. */
export type Problem = { kind: 'never' | 'gone' | 'empty' | 'away'; id: string; name: string; text: string };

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
/** Why it can never be met: what it names is not in the game. An empty place in "any of these" is no harm: old engines leave them there. */
function gone(req: Requireds): string | undefined {
    const missing = (id: string | undefined, what: string) => id ? `it needs “${id}”, and there is no such ${what}` : `it has a requirement that names no ${what}`;
    const lost = (ids: string[] | undefined, map: { has(id: string): boolean }) => ids?.find((id) => id && !map.has(id));
    switch (req.type) {
        case 'id':
        case 'choice': return (req.type === 'choice' || req.required) && !choiceMap.has(idOf(req)) && !variableMap.has(idOf(req)) ? missing(idOf(req), 'card') : undefined;
        case 'or': {
            const dead = (req.orRequireds ?? []).map(gone).filter((why) => why !== undefined);
            return req.required && dead.length && req.orRequireds!.length - dead.length < Number(req.orNum ?? 1) ? dead[0] : undefined;
        }
        case 'points':
        case 'pointCompare': return !pointTypeMap.has(req.reqId) ? missing(req.reqId, 'points') : undefined;
        case 'gid': return !globalReqMap.has(req.reqId) ? missing(req.reqId, 'shared requirement') : undefined;
        case 'selFromRows': { const id = lost(req.selRows, rowMap); return id && missing(id, 'row'); }
        case 'selFromGroups': { const id = lost(req.selGroups, groupMap); return id && missing(id, 'group'); }
    }
}
const deadIn = (list: Requireds[] | undefined) => (list ?? []).filter((req) => !req.requireds?.length).map(gone).find((why) => why !== undefined);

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
    const placeOf = (id: string) => choiceMap.get(id)!;
    const asks = (id: string) => [...placeOf(id).choice.requireds ?? [], ...placeOf(id).row.requireds ?? []];
    const needs = new Map<string, string[]>(), bans = new Map<string, string[]>();
    const needsOf = (id: string) => needs.get(id) ?? needs.set(id, certain(asks(id), true)).get(id)!;
    const bansOf = (id: string) => bans.get(id) ?? bans.set(id, certain(asks(id), false)).get(id)!;
    const name = (id: string) => `“${choiceName(placeOf(id).choice as Choice)}”`;

    function never(choice: Choice): string | undefined {
        if (choice.isNotSelectable || given.has(choice.id)) return;
        const all = new Set<string>(), queue = [choice.id];
        for (let id; (id = queue.pop()); ) for (const next of needsOf(id)) {
            if (next === choice.id) return id === choice.id ? 'It needs itself' : `It needs ${name(id)}, which needs this card`;
            if (all.has(next) || given.has(next)) continue;
            all.add(next);
            queue.push(next);
        }
        // Only of the card itself: what another one forbids was asked when that one was taken. "Not itself" is how a button hides after a click.
        for (const ban of bansOf(choice.id)) if (ban !== choice.id && needsOf(choice.id).includes(ban)) return `It needs ${name(ban)} and forbids it`;
        // Two at once from a row that lets the player have fewer.
        const rows = new Map<Row, number>();
        for (const id of new Set(needsOf(choice.id))) if (!given.has(id) && countsInRow(placeOf(id).choice)) rows.set(placeOf(id).row, (rows.get(placeOf(id).row) ?? 0) + 1);
        for (const [home, count] of rows) if (home.allowedChoices > 0 && count > home.allowedChoices && !roomier.has(home.id)) {
            return `It needs ${count} from “${rowName(home)}”, where only ${home.allowedChoices} can be taken`;
        }
    }

    for (const row of app.rows) {
        const dead = deadIn(row.requireds);
        if (dead) problems.push({ kind: 'gone', id: row.id, name: rowName(row), text: `Players never see this section: ${dead}` });
    }
    for (const choice of cards) {
        const about = { id: choice.id, name: choiceName(choice) };
        const dead = deadIn(choice.requireds);
        if (dead) problems.push({ kind: 'gone', ...about, text: `Nobody can take it: ${dead}` });
        for (const score of choice.scores ?? []) {
            const why = deadIn(score.requireds) ?? (score.id && !pointTypeMap.has(score.id) ? `there are no points “${score.id}”` : undefined);
            if (why) { problems.push({ kind: 'gone', ...about, text: `One of its prices never counts: ${why}` }); break; }
        }
        const closed = never(choice);
        if (closed) problems.push({ kind: 'never', ...about, text: closed });
        if (!choice.isNotSelectable && !choice.image && !`${choice.title}${choice.text}`.replace(/<[^>]*>|&nbsp;|\s/g, '') && !choice.addons?.length) problems.push({ kind: 'empty', ...about, text: 'Empty' });
        if (/^https?:/.test(choice.image)) problems.push({ kind: 'away', ...about, text: 'Its picture is on another site' });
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
