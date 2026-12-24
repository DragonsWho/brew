// Lab 'req-sentence': one plain sentence per requirement, read from the same fields the engine
// checks (core/store/engine/requirements.ts checkReq). Display only; never writes the requirement.
import { choiceMap, pointTypeMap, groupMap, rowMap, wordMap, globalReqMap } from '$core/store/state/app.svelte';
import { many, t } from '$lib/store/editor/words.svelte';
import type { Requireds } from '$core/store/types';
import { POINT, GROUP, ROW } from '$core/store/constants';

const OP: Record<string, string> = { '1': 'more than', '2': 'at least', '3': 'exactly', '4': 'at most', '5': 'less than', '6': 'not' };

const plain = (s: string | undefined) => (s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const q = (s: string) => `“${s}”`;
const choiceName = (id: string) => q(plain(choiceMap.get(id)?.choice.title) || id || '?');
const pointName = (id: string) => q(pointTypeMap.get(id)?.name || id || '?');
const list = (ids: string[] | undefined, name: (id: string) => string) => (ids && ids.length ? ids.map(name).join(', ') : t('(none chosen)'));
const groupName = (id: string) => q(groupMap.get(id)?.name || id);
const rowName = (id: string) => q(plain(rowMap.get(id)?.title) || id);

function target(r: Requireds): string {
    let to: string;
    switch (r.cmpType) {
        case POINT: to = pointName(r.reqId1); break;
        case GROUP: to = t('as in groups {}', list(r.selTargets, groupName)); break;
        case ROW: to = t('as in rows {}', list(r.selTargets, rowName)); break;
        default: to = `${r.reqPoints ?? 0}`;
    }
    return r.more && r.more.length ? `${to} (±${r.more.length} ${many(r.more.length, 'more term', 'more terms')})` : to;
}

export function reqSentence(r: Requireds): string {
    const op = t(OP[r.operator ?? ''] ?? '?');
    const yes = r.required;
    let s: string;
    switch (r.type) {
        case 'id': s = yes ? t('{} is taken', choiceName(r.reqId)) : t('{} is not taken', choiceName(r.reqId)); break;
        case 'points':
        case 'pointCompare': s = yes ? `${pointName(r.reqId)} ${op} ${target(r)}` : t('Never true (unticked "required" does not apply to points)'); break;
        case 'choice': s = yes ? t('{} taken {} {}×', choiceName(r.reqId), op, target(r)) : t('Never true (unticked "required" does not apply here)'); break;
        case 'selFromGroups': s = yes ? t('Taken in groups {}: {} {}', list(r.selGroups, groupName), op, target(r)) : t('Never true (unticked "required")'); break;
        case 'selFromRows': s = yes ? t('Taken in rows {}: {} {}', list(r.selRows, rowName), op, target(r)) : t('Never true (unticked "required")'); break;
        case 'selFromWhole': s = yes ? t('Taken in the whole game: {} {}', op, target(r)) : t('Never true (unticked "required")'); break;
        case 'or': {
            const n = r.orRequireds?.length ?? 0;
            const k = r.orNum ?? 1;
            const parts = (r.orRequireds || []).map((x) => reqSentence(x)).join(' / ');
            s = yes ? t('At least {} of {}: {}', k, n, parts) : t('Fewer than {} of {}: {}', Math.max(n - k + 1, 0), n, parts);
            break;
        }
        case 'gid': s = t(yes ? 'Shared requirement {} holds' : 'Shared requirement {} does not hold', q(globalReqMap.get(r.reqId)?.name || r.reqId)); break;
        case 'word': {
            const opts = (r.orRequired || []).map((x) => q(x.req ?? '')).join(', ');
            // Upstream checks the same way for ticked and unticked (known-issues #6).
            s = t('Word {} is one of {}', q(wordMap.get(r.reqId)?.id || r.reqId), opts || t('(none)'));
            break;
        }
        case 'custom': {
            s = t('Formula: {}', r.reqId || t('(empty)'));
            break;
        }
        default: s = `(${r.type})`;
    }
    const nested = r.requireds?.length ? ` – ${t('and {}', r.requireds.length)} ${many(r.requireds.length, 'nested condition', 'nested conditions')}` : '';
    return s + nested;
}
