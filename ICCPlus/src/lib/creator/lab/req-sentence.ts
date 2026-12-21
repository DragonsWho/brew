// Lab 'req-sentence': one plain sentence per requirement, read from the same fields the engine
// checks (core/store/engine/requirements.ts checkReq). Display only; never writes the requirement.
import { choiceMap, pointTypeMap, groupMap, rowMap, wordMap, globalReqMap } from '$core/store/state/app.svelte';
import type { Requireds } from '$core/store/types';
import { POINT, GROUP, ROW } from '$core/store/constants';

const OP: Record<string, string> = { '1': '>', '2': '≥', '3': '=', '4': '≤', '5': '<', '6': '≠' };

const plain = (s: string | undefined) => (s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const q = (s: string) => `“${s}”`;
const choiceName = (id: string) => q(plain(choiceMap.get(id)?.choice.title) || id || '?');
const pointName = (id: string) => q(pointTypeMap.get(id)?.name || id || '?');
const list = (ids: string[] | undefined, name: (id: string) => string) => (ids && ids.length ? ids.map(name).join(', ') : '(none chosen)');
const groupName = (id: string) => q(groupMap.get(id)?.name || id);
const rowName = (id: string) => q(plain(rowMap.get(id)?.title) || id);

function target(r: Requireds): string {
    let t: string;
    switch (r.cmpType) {
        case POINT: t = `points ${pointName(r.reqId1)}`; break;
        case GROUP: t = `picked in groups ${list(r.selTargets, groupName)}`; break;
        case ROW: t = `picked in rows ${list(r.selTargets, rowName)}`; break;
        default: t = `${r.reqPoints ?? 0}`;
    }
    return r.more && r.more.length ? `${t} (±${r.more.length} more term${r.more.length > 1 ? 's' : ''})` : t;
}

export function reqSentence(r: Requireds): string {
    const op = OP[r.operator ?? ''] ?? '?';
    const yes = r.required;
    let s: string;
    switch (r.type) {
        case 'id': s = `${choiceName(r.reqId)} is ${yes ? '' : 'NOT '}selected`; break;
        case 'points':
        case 'pointCompare': s = yes ? `Points ${pointName(r.reqId)} ${op} ${target(r)}` : 'Never true (unticked "required" does not apply to points)'; break;
        case 'choice': s = yes ? `${choiceName(r.reqId)} taken ${op} ${target(r)} time(s)` : 'Never true (unticked "required" does not apply here)'; break;
        case 'selFromGroups': s = yes ? `Choices picked in groups ${list(r.selGroups, groupName)} ${op} ${target(r)}` : 'Never true (unticked "required")'; break;
        case 'selFromRows': s = yes ? `Choices picked in rows ${list(r.selRows, rowName)} ${op} ${target(r)}` : 'Never true (unticked "required")'; break;
        case 'selFromWhole': s = yes ? `Choices picked in the whole project ${op} ${target(r)}` : 'Never true (unticked "required")'; break;
        case 'or': {
            const n = r.orRequireds?.length ?? 0;
            const k = r.orNum ?? 1;
            const parts = (r.orRequireds || []).map((x) => reqSentence(x)).join(' / ');
            s = yes ? `At least ${k} of ${n}: ${parts}` : `Fewer than ${Math.max(n - k + 1, 0)} of ${n}: ${parts}`;
            break;
        }
        case 'gid': s = `Shared requirement ${q(globalReqMap.get(r.reqId)?.name || r.reqId)} ${yes ? 'holds' : 'does not hold'}`; break;
        case 'word': {
            const opts = (r.orRequired || []).map((x) => q(x.req ?? '')).join(', ');
            // Upstream checks the same way for ticked and unticked (known-issues #6).
            s = `Word ${q(wordMap.get(r.reqId)?.id || r.reqId)} is one of ${opts || '(none)'}`;
            break;
        }
        case 'custom': {
            s = `Formula: ${r.reqId || '(empty)'}`;
            // known-issues #8: @antv/expr has no '==', such a formula is always false.
            if (/(^|[^=!<>])==($|[^=])/.test(r.reqId || '')) s += ' – ⚠ write === instead of ==, otherwise this is never true';
            break;
        }
        default: s = `(${r.type})`;
    }
    const nested = r.requireds?.length ? ` – and ${r.requireds.length} nested condition${r.requireds.length > 1 ? 's' : ''}` : '';
    return s + nested;
}
