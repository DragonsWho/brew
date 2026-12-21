// References between elements: when a choice or a row gets another id, everything that names it follows.

import { ROW } from '$core/store/constants';

export type Renamed = { choice: Map<string, string>; row: Map<string, string> };
export const noRenames = (): Renamed => ({ choice: new Map(), row: new Map() });

const CHOICE = ['activatedId', 'activateThisChoice', 'deactivateThisChoice', 'discountChoices', 'scrollObjectId'];
const ROWS = ['selRows', 'discountRows', 'duplicateRowId', 'duplicateRowPlace', 'hiddenContentsRow', 'idOfAllowChoice', 'scrollRowId'];
const EITHER = ['changeTemplatesList', 'changeWidthList'];

const rename = (ref: string, map: Map<string, string>) => {
    const [id, ...times] = ref.split('/ON#');
    return [map.get(id) ?? id, ...times].join('/ON#');
};
// One id, a comma list of ids or an array of them.
function renameField(node: any, key: string, map: Map<string, string>) {
    const value = node[key];
    if (typeof value === 'string') {
        const next = value.split(',').map((id) => rename(id, map)).join(',');
        if (next !== value) node[key] = next;
    } else if (Array.isArray(value)) {
        value.forEach((id, i) => { if (typeof id === 'string' && map.has(id.split('/ON#')[0])) value[i] = rename(id, map); });
    }
}

/** Rewrites the references inside `node` (the project, a row, a choice...) in place. */
export function renameRefs(node: any, renamed: Renamed) {
    if (!node || typeof node !== 'object' || !(renamed.choice.size || renamed.row.size)) return;
    if (Array.isArray(node)) {
        for (const item of node) renameRefs(item, renamed);
        return;
    }
    for (const key of CHOICE) renameField(node, key, renamed.choice);
    for (const key of ROWS) renameField(node, key, renamed.row);
    for (const key of EITHER) {
        renameField(node, key, renamed.choice);
        renameField(node, key, renamed.row);
    }
    if (node.cmpType === ROW) renameField(node, 'selTargets', renamed.row);
    // A requirement's reqId names a choice, a point type, a word... by its type.
    if (typeof node.reqId === 'string') {
        if (node.type === 'id' || node.type === 'choice') renameField(node, 'reqId', renamed.choice);
        else if (node.type === 'custom') {
            node.reqId = node.reqId.replace(/\{(choice|row):([^{}]+)\}/g, (_: string, type: 'choice' | 'row', id: string) => `{${type}:${renamed[type].get(id) ?? id}}`);
        }
    }
    for (const value of Object.values(node)) if (value && typeof value === 'object') renameRefs(value, renamed);
}
