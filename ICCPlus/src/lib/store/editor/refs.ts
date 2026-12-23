// References between the parts of a project: when something gets another id, everything that names it follows.
// Texts are not searched: a word's id inside a title or a text stays as the author typed it.

import { CHOICE, GLOBALREQ, GROUP, POINT, ROW, WORD } from '$core/store/constants';

export type Kind = 'choice' | 'row' | 'group' | 'point' | 'variable' | 'globalReq' | 'word' | 'rowDesign' | 'choiceDesign' | 'sfx';
export type Renamed = Partial<Record<Kind, Map<string, string>>>;

// Fields that hold ids of the kind: one id, a comma list or an array; a choice id can carry '/ON#<times>'.
const FIELDS: Record<Kind, string[]> = {
    choice: ['activatedId', 'activateThisChoice', 'deactivateThisChoice', 'discountChoices', 'scrollObjectId', 'changeTemplatesList', 'changeWidthList'],
    row: ['selRows', 'discountRows', 'duplicateRowId', 'duplicateRowPlace', 'hiddenContentsRow', 'idOfAllowChoice', 'scrollRowId', 'changeTemplatesList', 'changeWidthList'],
    group: ['groups', 'selGroups', 'discountGroups', 'resultGroupId', 'groupElements', 'changeTemplatesList', 'changeWidthList'],
    point: ['discountPointTypes', 'pointTypeToMultiply', 'pointTypeToDivide', 'pointTypeToSet'],
    variable: ['changedVariables', 'buttonId', 'activatedId'],
    globalReq: ['activatedId'],
    word: ['idOfTheTextfieldWord'],
    rowDesign: ['rowDesignGroups', 'designGroups'],
    choiceDesign: ['objectDesignGroups', 'designGroups'],
    sfx: ['sfxIdOnSelect', 'sfxIdOnDeselect'],
};
// What a requirement compares: its reqId by its type, the operands in `more` by their cmpType.
const REQ: Record<string, Kind> = { id: 'choice', choice: 'choice', points: 'point', pointCompare: 'point', gid: 'globalReq', word: 'word' };
const CMP: Record<number, Kind> = { [POINT]: 'point', [CHOICE]: 'choice', [ROW]: 'row', [GROUP]: 'group', [WORD]: 'word', [GLOBALREQ]: 'globalReq' };
const FORMULA: Record<string, Kind> = { point: 'point', choice: 'choice', row: 'row', word: 'word', variable: 'variable', req: 'globalReq' };

const renameId = (ref: string, map: Map<string, string>) => {
    const [id, ...times] = ref.split('/ON#');
    return [map.get(id) ?? id, ...times].join('/ON#');
};
function renameField(node: any, key: string, map: Map<string, string> | undefined) {
    const value = node[key];
    if (!map || !value) return;
    if (typeof value === 'string') {
        const next = value.split(',').map((id) => renameId(id, map)).join(',');
        if (next !== value) node[key] = next;
    } else if (Array.isArray(value)) {
        value.forEach((id, i) => { if (typeof id === 'string' && map.has(id.split('/ON#')[0])) value[i] = renameId(id, map); });
    }
}

/** Rewrites the references inside `node` (the project, a row, a choice...) in place. */
export function renameRefs(node: any, renamed: Renamed) {
    if (!node || typeof node !== 'object' || !Object.values(renamed).some((map) => map.size)) return;
    walk(node, renamed);
    for (const build of node.editorBuilds ?? []) build.code = `${build.code ?? ''}`.split(',').map((entry: string) => entry.replace(/^[^/]+|(?<=\/(?:RND|AND)#)[^/:]+(?=\/|$)/g, (id) => renamed.choice?.get(id) ?? renamed.row?.get(id) ?? id)).join(',');
    for (const player of node.editorPlayers ?? []) for (const pick of player.picks ?? []) pick.id = renamed.choice?.get(pick.id) ?? pick.id;
}
function walk(node: any, renamed: Renamed) {
    if (Array.isArray(node)) {
        for (const item of node) if (item && typeof item === 'object') walk(item, renamed);
        return;
    }
    for (const kind in renamed) for (const key of FIELDS[kind as Kind]) renameField(node, key, renamed[kind as Kind]);
    if ('idx' in node) renameField(node, 'id', renamed.point); // a score
    if (node.multiplyPointtypeIsId) renameField(node, 'multiplyWithThis', renamed.point);
    if (typeof node.setWithThis === 'string' && renamed.point) {
        node.setWithThis = node.setWithThis.replace(/\{([^{}]+)\}/g, (_: string, id: string) => `{${renamed.point!.get(id) ?? id}}`);
    }
    if (node.type === 'custom' && typeof node.reqId === 'string') {
        node.reqId = node.reqId.replace(/\{([^:{}]+):([^{}]+)\}/g, (_: string, type: string, id: string) => `{${type}:${renamed[FORMULA[type]]?.get(id) ?? id}}`);
    } else {
        for (const key of ['reqId', 'reqId1']) renameField(node, key, renamed[REQ[node.type]]);
    }
    if (node.cmpType in CMP) {
        renameField(node, 'selTargets', renamed[CMP[node.cmpType]]);
        if (!('reqId' in node)) renameField(node, 'id', renamed[CMP[node.cmpType]]);
    }
    for (const key in node) if (node[key] && typeof node[key] === 'object') walk(node[key], renamed);
}
