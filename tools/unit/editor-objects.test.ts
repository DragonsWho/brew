// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { app, choiceMap, defaultApp, groupMap, objectDesignMap, rowMap } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { cloneRow, createNewRow, deleteRow, moveChoice, moveRowDown } from '$lib/store/editor/rows';
import { addScore, commitChoiceId, commitRowId, insertAddons, insertChoice, joinGroup, leaveGroup, moveChoices, removeAddon, removeChoice, removeScore } from '$lib/store/editor/objects';
import { choiceContext, groupContext, pasteObject, scoreContext } from '$lib/store/editor/clipboard';
import { renameRefs } from '$lib/store/editor/refs';
import { menuVariables } from '$lib/store/editor/state.svelte';
import { importElement } from '$lib/store/editor/import-export';

const req = (reqId: string, more = {}) => ({ required: true, type: 'id', reqId, requireds: [], orRequired: [], orRequireds: [], ...more });
const addon = (id: string, more = {}) => ({ id, title: id, text: '', isSelectable: true, requireds: [], scores: [], groups: [], ...more });
const choice = (id: string, more = {}) => ({ id, title: id, text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
const row = (id: string, objects: object[], more = {}) => ({ id, title: id, requireds: [], objects, ...more });

const a = app as any;
/** Every map and group list agrees with the rows, as after a fresh load. */
function consistent() {
  const choices = new Set<string>();
  const rows = new Set<string>();
  for (const list of [a.rows, a.backpack]) list.forEach((r: any, i: number) => {
    rows.add(r.id);
    expect(r.index, r.id).toBe(i);
    expect(rowMap.get(r.id), r.id).toBe(r);
    r.objects.forEach((c: any, j: number) => {
      expect(c.index, c.id).toBe(j);
      for (const x of [c, ...c.addons.filter((y: any) => y.isSelectable)]) {
        expect(choices.has(x.id), `${x.id} twice`).toBe(false);
        choices.add(x.id);
        expect(choiceMap.get(x.id)?.choice, x.id).toBe(x);
        expect(choiceMap.get(x.id)?.row, x.id).toBe(r);
        for (const g of x.groups ?? []) expect(groupMap.get(g)?.elements).toContain(x.id);
      }
      for (const x of c.addons) expect(x.parentId).toBe(c.id);
    });
  });
  expect([...choiceMap.keys()].sort()).toEqual([...choices].sort());
  expect([...rowMap.keys()].sort()).toEqual([...rows].sort());
  for (const g of a.groups) {
    for (const id of g.elements) expect(choices.has(id), `group keeps ${id}`).toBe(true);
    for (const id of g.rowElements) expect(rows.has(id), `group keeps ${id}`).toBe(true);
  }
}

beforeEach(async () => {
  await initializeApp({
    ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
    groups: [{ id: 'g', name: 'G', elements: ['c1', 'a1'], rowElements: ['r1'] }],
    objectDesignGroups: [{ id: 'd', name: 'D', elements: ['c1'], backpackElements: ['b1'], activatedId: 'c1' }],
    rows: [
      row('r1', [choice('c1', { groups: ['g'], objectDesignGroups: ['d'], addons: [addon('a1', { groups: ['g'] }), { id: '', title: 'note', text: '', requireds: [] }] }),
        choice('c2', { requireds: [req('c1/ON#2'), req('', { type: 'selFromRows', selRows: ['r1'] })], activateOtherChoice: true, activateThisChoice: 'c1/ON#2,c3,r1' })], { groups: ['g'] }),
      row('r2', [choice('c3', { requireds: [req('{choice:c1} + {row:r1} + {point:c1}', { type: 'custom' }), req('c1', { type: 'points' })] })]),
    ],
    backpack: [row('br', [choice('b1', { objectDesignGroups: ['d'] })], { isBackpack: true })],
  } as any);
  consistent();
});

describe('rows and choices stay in step with the maps and groups', () => {
  it('paste before a choice', () => {
    a.tmpChoice = [JSON.parse(JSON.stringify(a.rows[0].objects[0]))];
    a.tmpChoice[0].title = 'pasted';
    pasteObject(a.rows[0], 1);
    expect(a.rows[0].objects.map((c: any) => c.title)).toEqual(['c1', 'pasted', 'c2']);
    pasteObject(a.rows[1], -1);
    expect(a.rows[1].objects[1].title).toBe('pasted');
    consistent();
  });
  it('a copy starts not chosen', () => {
    Object.assign(a.rows[0].objects[0], { isActive: true, multipleUseVariable: 3, forcedActivated: true, scores: [{ idx: 's', id: 'p', value: 1, requireds: [], isActiveMul: [true], discountIsOn: true }] });
    const copy = insertChoice(a.rows[1], a.rows[0].objects[0]) as any;
    expect([copy.isActive, copy.multipleUseVariable, copy.forcedActivated, copy.scores[0].isActiveMul, copy.scores[0].discountIsOn]).toEqual([false, 0, undefined, undefined, undefined]);
    expect(copy.scores[0].idx).not.toBe('s');
    expect(a.rows[0].objects[0].isActive).toBe(true);
    consistent();
  });
  it('rows: copy, new, move, delete, on the page and in the backpack', () => {
    cloneRow(a.rows[0], 0);
    createNewRow(1);
    createNewRow(-1);
    moveRowDown(0);
    expect(a.rows).toHaveLength(5);
    consistent();
    cloneRow(a.backpack[0], 0, a.backpack);
    createNewRow(0, a.backpack);
    expect(a.backpack.map((r: any) => r.isBackpack)).toEqual([true, true, true]);
    expect(objectDesignMap.get('d')!.backpackElements).toEqual(['b1', a.backpack[2].objects[0].id]);
    consistent();
    a.checkDeleteRow = false;
    while (a.rows.length) deleteRow(a.rows[0], 0);
    while (a.backpack.length) deleteRow(a.backpack[0], 0, a.backpack);
    consistent();
    expect(objectDesignMap.get('d')!.backpackElements).toEqual([]);
  });
  it('choices: move, delete; addons: add, delete', () => {
    moveChoice(a.rows[0], 0, a.rows[1], 1);
    consistent();
    moveChoices(a.rows[1], 0, 2, a.rows[0]);
    consistent();
    expect(a.rows[0].objects.map((c: any) => c.id)).toEqual(['c2', 'c3', 'c1']);
    moveChoice(a.rows[0], 2, a.rows[0], 0);
    insertAddons(a.rows[0], a.rows[0].objects[1], a.rows[0].objects[0].addons);
    consistent();
    removeAddon(a.rows[0].objects[0], 0);
    removeChoice(a.rows[0], 1);
    consistent();
  });
});

describe('references follow an id', () => {
  it('of a point type, a group, a requirement', () => {
    const node = {
      groups: ['g', 'h'], activatedId: 'q', multiplyPointtypeIsId: true, multiplyWithThis: 'gold', setWithThis: '{gold} * 2 + {silver}', pointTypeToSet: ['gold'],
      scores: [{ idx: 's1', id: 'gold', requireds: [{ type: 'pointCompare', reqId: 'gold', reqId1: 'gold' }] }],
      requireds: [{ type: 'id', reqId: 'gold' }, { type: 'gid', reqId: 'q' }, { type: 'custom', reqId: '{point:gold} > {choice:gold}' },
        { type: 'points', reqId: 'silver', more: [{ type: 'id', cmpType: 1, id: 'gold' }, { cmpType: 4, selTargets: ['g'] }] }],
    };
    renameRefs(node, { point: new Map([['gold', 'coin']]), group: new Map([['g', 'team']]), globalReq: new Map([['q', 'quest']]) });
    expect(node).toEqual({
      groups: ['team', 'h'], activatedId: 'quest', multiplyPointtypeIsId: true, multiplyWithThis: 'coin', setWithThis: '{coin} * 2 + {silver}', pointTypeToSet: ['coin'],
      scores: [{ idx: 's1', id: 'coin', requireds: [{ type: 'pointCompare', reqId: 'coin', reqId1: 'coin' }] }],
      requireds: [{ type: 'id', reqId: 'gold' }, { type: 'gid', reqId: 'quest' }, { type: 'custom', reqId: '{point:coin} > {choice:gold}' },
        { type: 'points', reqId: 'silver', more: [{ type: 'id', cmpType: 1, id: 'coin' }, { cmpType: 4, selTargets: ['team'] }] }],
    });
  });
  it('of a choice', () => {
    a.rows[0].objects[0].id = 'fire';
    commitChoiceId(a.rows[0].objects[0], a.rows[0], 'c1');
    const [, c2] = a.rows[0].objects;
    expect(c2.requireds[0].reqId).toBe('fire/ON#2');
    expect(c2.activateThisChoice).toBe('fire/ON#2,c3,r1');
    expect(a.rows[1].objects[0].requireds.map((r: any) => r.reqId)).toEqual(['{choice:fire} + {row:r1} + {point:c1}', 'c1']);
    expect(a.objectDesignGroups[0].activatedId).toBe('fire');
    expect(a.objectDesignGroups[0].elements).toEqual(['fire']);
    consistent();
  });
  it('of a row; a taken id gets a suffix', () => {
    a.rows[0].id = 'r2';
    commitRowId(a.rows[0], 'r1');
    expect(a.rows[0].id).toBe('r2_dup');
    expect(a.rows[0].objects[1].requireds[1].selRows).toEqual(['r2_dup']);
    expect(a.rows[1].objects[0].requireds[0].reqId).toBe('{choice:c1} + {row:r2_dup} + {point:c1}');
    consistent();
  });
  it('of an imported row whose ids are taken', () => {
    const file = { version: '2.11.4', ...JSON.parse(JSON.stringify(a.rows[0])) };
    importElement('row', file, 1, null);
    const [c1, c2] = a.rows[1].objects;
    expect([a.rows[1].id, c1.id, c1.addons[0].id]).toEqual(['r1_dup', 'c1_dup', 'a1_dup']);
    expect(c2.requireds[0].reqId).toBe('c1_dup/ON#2');
    expect(c2.requireds[1].selRows).toEqual(['r1_dup']);
    expect(c2.activateThisChoice).toBe('c1_dup/ON#2,c3,r1');
    expect(a.rows[0].objects[1].requireds[0].reqId).toBe('c1/ON#2');
    consistent();
  });
});

describe('groups of a choice', () => {
  it('a choice that leaves a group does not take its row along', () => {
    leaveGroup(a.rows[0].objects[0], 'groups', 0);
    expect(a.rows[0].objects[0].groups).toEqual([]);
    expect(a.groups[0].elements).toEqual(['a1']);
    expect(a.groups[0].rowElements).toEqual(['r1']);
    consistent();
  });
  it('a group listed twice is left with the last entry', () => {
    const c = a.rows[0].objects[0];
    joinGroup(c, 'groups', 'g');
    leaveGroup(c, 'groups', 0);
    expect(a.groups[0].elements).toContain('c1');
    leaveGroup(c, 'groups', 0);
    expect(a.groups[0].elements).not.toContain('c1');
  });
  it('a design group keeps the backpack apart', () => {
    leaveGroup(a.backpack[0].objects[0], 'objectDesignGroups', 0);
    expect(a.objectDesignGroups[0]).toMatchObject({ elements: ['c1'], backpackElements: [] });
    joinGroup(a.backpack[0].objects[0], 'objectDesignGroups', 'd');
    expect(a.objectDesignGroups[0]).toMatchObject({ elements: ['c1'], backpackElements: ['b1'] });
  });
  it('scores come and go', () => {
    const c = a.rows[0].objects[0];
    addScore(c);
    expect(c.scores).toHaveLength(1);
    removeScore(c, 0);
    expect(c.scores).toHaveLength(0);
  });
});

describe('the clipboard menu', () => {
  const open = (show: (e: MouseEvent) => void) => {
    const button = document.body.appendChild(document.createElement('div')).appendChild(document.createElement('button'));
    button.oncontextmenu = show;
    button.dispatchEvent(new MouseEvent('contextmenu'));
  };
  it('offers no import for groups after a menu that has one', () => {
    const [c1, c2] = a.rows[0].objects;
    open((e) => scoreContext(e, c1));
    expect(menuVariables).toMatchObject({ importType: 'score' });
    open((e) => groupContext(e, c1));
    expect(menuVariables).toMatchObject({ importType: '', parent: null });
    menuVariables.copy();
    open((e) => groupContext(e, c2));
    menuVariables.paste();
    expect(c2.groups).toEqual(['g']);
    consistent();
  });
  it('copies a choice', () => {
    open((e) => choiceContext(e, a.rows[0], a.rows[0].objects[0]));
    expect(menuVariables.importNum).toBe(1);
    menuVariables.copy();
    menuVariables.paste();
    expect(a.rows[0].objects).toHaveLength(3);
    consistent();
  });
});
