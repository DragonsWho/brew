// @vitest-environment happy-dom
// Which of several discounts of one score is in force (known-issues #25).
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp, pointTypeMap } from '$core/store/state/app.svelte';
import { deselectObject, selectObject } from '$core/store/engine/select';

const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const minus = (id: string, value: number, more = {}) => choice(id, {
    discountOther: true, isDisChoices: true, discountChoices: ['item'], discountRows: [], discountGroups: [], discountPointTypes: [],
    discountOperator: '1', discountValue: value, ...more,
});
const stackable = { stackableDiscount: true };

async function game(discounts: any[]) {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
        pointTypes: [{ id: 'p', name: 'p', startingSum: 100, initValue: 100 }],
        rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0,
            objects: [choice('item', { scores: [{ id: 'p', idx: 's', value: 20, type: '', requireds: [] }] }), ...discounts] }],
    } as any);
}
const get = (id: string) => choiceMap.get(id)!.choice;
const toggle = (id: string) => (get(id).isActive ? deselectObject : selectObject)(get(id), app.rows[0], { linkedObjects: [] } as any);
const paid = () => 100 - pointTypeMap.get('p')!.startingSum;

it('two stackable ones stay when a third goes and a single one is worse', async () => {
    await game([minus('s1', 3, stackable), minus('s2', 3, stackable), minus('one', 1)]);
    for (const id of ['item', 's1', 's2', 'one']) await toggle(id);
    expect(paid()).toBe(14);
    await toggle('s2');
    expect(paid()).toBe(17);
});

it('a better single one switches off the active ones, not the first ones', async () => {
    await game([minus('small', 1), minus('s1', 3, stackable), minus('s2', 3, stackable), minus('big', 9)]);
    for (const id of ['item', 'small', 's1', 's2', 'big']) await toggle(id);
    expect(paid()).toBe(11);
    expect(get('item').scores[0].discounts!.map((d: any) => `${d.id} ${d.state}`)).toEqual(['small 0', 's1 0', 's2 0', 'big 1']);
    await toggle('big');
    expect(paid()).toBe(14);
});

// s1 + counted (14) beat "one" (15); another choice takes the only place of "counted", and "one" beats s1 alone (18).
it('a full counting discount hands over to the best of the rest', async () => {
    await game([choice('other', { scores: [{ id: 'p', idx: 't', value: 4, type: '', requireds: [] }] }),
        minus('s1', 2, stackable), minus('one', 5),
        minus('counted', 4, { ...stackable, useDiscountCount: true, discountCount: 1, discountChoices: ['item', 'other'] })]);
    for (const id of ['s1', 'counted', 'one', 'other', 'item']) await toggle(id);
    expect(paid()).toBe(15);
});
