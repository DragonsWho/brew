// Why a card cannot be taken now, for the author: every condition with what is true of it at the moment.
import { choiceMap, globalReqMap, groupMap, pointTypeMap, rowMap } from '$core/store/state/app.svelte';
import { checkReq, checkRequirements, sidesOf } from '$core/store/engine/requirements';
import { checkPoints } from '$core/store/engine/points';
import { countsInRow } from '$core/store/engine/select';
import { plainText } from '$core/store/text/html';
import type { Choice, Requireds, Row } from '$core/store/types';
import { reqSentence } from '$lib/creator/lab/req-sentence';
import { idOf, modeOf, modeText } from './requirements';
import { choiceName, rowName } from './labels';

export type Reason = { met: boolean; text: string; /** What is so now. */ now?: string; /** The card it is about. */ card?: string; parts?: Reason[] };

const WORDS: Record<string, string> = { 1: 'more than', 2: 'at least', 3: 'exactly', 4: 'at most', 5: 'less than', 6: 'not' };
const names = (ids: string[] | undefined, name: (id: string) => string) => (ids ?? []).map(name).join(', ') || '?';

function what(req: Requireds): string | undefined {
    switch (req.type) {
        case 'points': return pointTypeMap.get(req.reqId)?.name || req.reqId;
        case 'choice': return `${titleOf(req.reqId)}, times taken:`;
        case 'selFromRows': return `Taken in ${names(req.selRows, (id) => rowMap.has(id) ? rowName(rowMap.get(id)!) : id)}:`;
        case 'selFromGroups': return `Taken in the group ${names(req.selGroups, (id) => groupMap.get(id)?.name || id)}:`;
        case 'selFromWhole': return 'Taken in the whole game:';
    }
}
const titleOf = (id: string) => choiceMap.has(id) ? choiceName(choiceMap.get(id)!.choice as Choice) : id;

function reason(req: Requireds): Reason {
    const isAsked = (req.requireds ?? []).every((when) => checkReq(when)), met = !isAsked || checkReq(req);
    const result = ((): Reason => {
        if (req.type === 'id') {
            const id = idOf(req), times = req.reqId.split('/ON#')[1];
            if (!choiceMap.has(id)) return { met, text: reqSentence(req) };
            return { met, card: id, text: `${titleOf(id)}${times ? ` ×${times}` : ''}`, now: req.required ? undefined : met ? 'not taken' : 'is taken' };
        }
        if (req.type === 'or') return { met, text: modeText(modeOf(req)), parts: (req.orRequireds ?? []).map(reason) };
        if (req.type === 'gid') {
            const shared = globalReqMap.get(req.reqId);
            return { met, text: `${req.required ? '' : 'Not: '}${shared?.name || req.reqId}`, parts: shared?.requireds.map(reason) };
        }
        const name = what(req);
        if (!name || !req.required) return { met, text: reqSentence(req) };
        const [left, right] = sidesOf(req);
        return { met, text: `${name} ${WORDS[req.operator ?? ''] ?? '?'} ${right}`, now: `now ${left}`, card: req.type === 'choice' ? req.reqId : undefined };
    })();
    return isAsked ? result : { ...result, now: 'does not count now', parts: undefined };
}

/** Asked after a click that did not take the card. Empty: the author wants it so, or it waits for something else. */
export function whyClosed(choice: Choice, row: Row): Reason[] {
    if (choice.isActive || row.isInfoRow || choice.isNotSelectable) return [];
    if (!checkRequirements(choice.requireds)) return choice.requireds.map(reason);
    if (!checkPoints(choice, true)) {
        const short = choice.scores.flatMap((score) => {
            const point = pointTypeMap.get(score.id), value = score.discountIsOn && score.appliedDiscount ? score.discountScore ?? score.value : score.value;
            if (!point?.belowZeroNotAllowed || !checkRequirements(score.requireds) || point.startingSum - value >= 0) return [];
            return [{ met: false, text: `${point.name || point.id}: it costs ${value}`, now: `now ${point.startingSum}` }];
        });
        return short.length ? short : [{ met: false, text: 'Points would fall below zero' }];
    }
    if (countsInRow(choice) && row.allowedChoices > 0 && row.currentChoices >= row.allowedChoices) {
        const taken = row.objects.filter((x) => x.isActive && countsInRow(x)).map((x) => ({ met: false, text: choiceName(x), card: x.id }));
        return [{ met: false, text: `${plainText(row.title) || 'This row'}: no more than ${row.allowedChoices}`, now: `now ${row.currentChoices}`, parts: taken }];
    }
    return [];
}
