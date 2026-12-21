// Version compare and the requirement migration (moved from format/load.ts).

import { type Requireds } from '../types';
import { POINT, NUMBER } from '../constants';
import { appVersion } from '../state/app.svelte';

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

                if (typeof cReq.selNum !== 'undefined') {
                    cReq.reqPoints = cReq.selNum;
                }

                if (typeof cReq.selFromOperators !== 'undefined') {
                    cReq.operator = operatorMap[cReq.selFromOperators];
                } else {
                    cReq.operator = '1';
                }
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
