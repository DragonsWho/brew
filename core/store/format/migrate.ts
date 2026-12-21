// Version compare and the requirement migration (moved from format/load.ts).

import { type Requireds } from '../types';
import { POINT, NUMBER, appVersion } from '../constants';

export function compareVersion(oldVersion: string | null = '1.18.9', currentVersion: string = appVersion) {
    const oldVer = oldVersion || '1.18.9';

    const isOldBeta = oldVer.endsWith('-beta');
    const isCurBeta = currentVersion.endsWith('-beta');

    const oldParts = oldVer.replace(/-beta$/, '').split('.').map(Number);
    const curParts = currentVersion.replace(/-beta$/, '').split('.').map(Number);

    const length = Math.max(oldParts.length, curParts.length);

    for (let i = 0; i < length; i++) {
        const oldNum = oldParts[i] || 0;
        const curNum = curParts[i] || 0;

        if (oldNum > curNum) return 1;
        if (oldNum < curNum) return -1;
    }

    if (isOldBeta !== isCurBeta) {
        return isOldBeta ? -1 : 1;
    }

    return 0;
}
export function migrateReq(req: Requireds, oldVersion: string | null = '1.18.9') {
    function migrateComparison(cReq: Requireds) {
        if (cReq.type === 'points' || cReq.type === 'pointCompare' || cReq.type === 'selFromGroups' || cReq.type === 'selFromRows' || cReq.type === 'selFromWhole') {
            if (cReq.type === 'selFromRows' || cReq.type === 'selFromGroups' || cReq.type === 'selFromWhole') {
                const operatorMap: Record<string, string> = {
                    '1': '2',
                    '2': '3',
                    '3': '4',
                    '4': '6'
                };

                // Old viewers read a missing selNum as 1 and a missing selFromOperators as '1' (at least).
                cReq.reqPoints = cReq.selNum ?? 1;
                cReq.operator = operatorMap[cReq.selFromOperators ?? '1'];
                // ... and "at least 0" as "nothing selected": `!(selNum > count || (selNum === 0 && count > 0))`.
                if (cReq.operator === '2' && Number(cReq.reqPoints) === 0) cReq.operator = '4';
            }
            if (typeof cReq.cmpType === 'undefined') {
                if (cReq.type === 'pointCompare') {
                    cReq.cmpType = POINT;
                } else {
                    cReq.cmpType = NUMBER;
                }
            }
            if (typeof cReq.more !== 'undefined') {
                for (let i = 0; i < cReq.more.length; i++) {
                    const more = cReq.more[i];

                    if (more.type === 'id') {
                        more.cmpType = POINT;
                    } else if (more.type === 'points') {
                        more.cmpType = NUMBER;
                    }
                }
            }
        } else if (cReq.type === 'or') {
            if (typeof cReq.orRequireds !== 'undefined') {
                for (let i = 0; i < cReq.orRequireds.length; i++) {
                    const orReq = cReq.orRequireds[i];

                    migrateComparison(orReq);
                }
            }
        }
        if (typeof cReq.requireds !== 'undefined') {
            for (let i = 0; i < cReq.requireds.length; i++) {
                const rReq = cReq.requireds[i];

                migrateComparison(rReq);
            }
        }
    }
    if (compareVersion(oldVersion, '2.11.0') === -1) {
        migrateComparison(req);
    }
}

// The reverse, for every file that leaves the editor: viewers before 2.11 (and upstream 2.11.x, which migrates on
// every load) take a "selected in row / group / all rows" requirement from selNum + selFromOperators, so an edit
// made only in reqPoints + operator would be lost there. Walks any saved data; comparisons with something other
// than a plain number did not exist before 2.11 and are left alone.
export function writeLegacyReqs(node: any) {
    if (!node || typeof node !== 'object') return;
    if ('required' in node && typeof node.type === 'string' && node.type.startsWith('selFrom')) {
        const n = Number(node.reqPoints);
        if (node.cmpType === NUMBER && !node.more?.length && Number.isFinite(n)) {
            const set = (num: number, op: string) => { node.selNum = num; node.selFromOperators = op; };
            const never = () => set(-1, '2'), always = () => set(-1, '4');
            switch (node.operator) {
                case '1': n + 1 > 0 ? set(n + 1, '1') : always(); break;
                case '2': n > 0 ? set(n, '1') : always(); break;
                case '3': set(n, '2'); break;
                case '4': n >= 0 ? set(n, '3') : never(); break;
                case '5': n - 1 >= 0 ? set(n - 1, '3') : never(); break;
                case '6': set(n, '4'); break;
            }
        }
    }
    for (const key of Object.keys(node)) writeLegacyReqs(node[key]);
}
