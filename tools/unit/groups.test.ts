// @vitest-environment happy-dom
// A group does nothing by itself; its settings say who names it.
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap, groupMap, rowMap } from '$core/store/state/app.svelte';
import { addResultRow, usesOfGroup } from '$lib/store/editor/groups';

beforeEach(() => { app.rows = []; app.backpack = []; app.groups = [{ id: 'gr', name: 'Magic', elements: [], rowElements: [] }]; for (const map of [choiceMap, rowMap, groupMap]) map.clear(); groupMap.set('gr', app.groups[0]); });
const card = (id: string, more: object) => ({ id, title: id, requireds: [], addons: [], scores: [], ...more });

it('names every place once, and not the members', () => {
    app.rows = [{ id: 'r', requireds: [], objects: [
        card('member', { groups: ['gr'] }), card('asks', { requireds: [{ type: 'or', orRequireds: [{ type: 'selFromGroups', selGroups: ['gr'] }, { type: 'selFromGroups', selGroups: ['gr'] }] }] }),
        card('takes', { activateThisChoice: 'x,gr/ON#1' }), card('drops', { deactivateThisChoice: 'gr' }), card('else', { activateThisChoice: 'grr' }),
    ] }, { id: 'shown', isResultRow: true, resultGroupId: 'gr', requireds: [], objects: [] }] as never;
    expect(usesOfGroup('gr').map(({ how, item }) => `${item.id} ${how}`)).toEqual(['asks needs', 'takes takes', 'drops drops', 'shown shows']);
});
it('makes a section that shows what was taken from it', () => {
    const row = addResultRow('gr');
    expect([app.rows.at(-1)!.id, row.title, row.isResultRow]).toEqual([row.id, 'Magic', true]);
    expect(usesOfGroup('gr')).toHaveLength(1);
});
