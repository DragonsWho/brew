// @vitest-environment happy-dom
// A counting discount used twice gives 4 places; one use less leaves 2, also for choices with several scores (known-issues #29).
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp, pointTypeMap } from '$core/store/state/app.svelte';
import { selectObject, selectedOneLess, selectedOneMore } from '$core/store/engine/select';

const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const get = (id: string) => choiceMap.get(id)!.choice;
const ITEMS = ['a', 'b', 'c', 'd'];

it.each([['one score', ['p']], ['two scores', ['p', 'q']]])('%s', async (_, points) => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
        pointTypes: points.map((id) => ({ id, name: id, startingSum: 100, initValue: 100 })),
        rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects: [
            choice('sale', { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: 3, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0,
                discountOther: true, isDisChoices: true, discountChoices: ITEMS, discountRows: [], discountGroups: [], discountPointTypes: [],
                discountOperator: '1', discountValue: 4, useDiscountCount: true, discountCount: 2 }),
            ...ITEMS.map((id) => choice(id, { scores: points.map((p) => ({ id: p, idx: id + p, value: 10, type: '', requireds: [] })) })),
        ] }],
    } as any);
    const [row, options] = [app.rows[0], () => ({ linkedObjects: [] }) as any];
    const paid = () => points.map((id) => 100 - pointTypeMap.get(id)!.startingSum);

    await selectedOneMore(get('sale'), row, options());
    await selectedOneMore(get('sale'), row, options());
    for (const id of ITEMS) await selectObject(get(id), row, options());
    expect(paid()).toEqual(points.map(() => 24));
    await selectedOneLess(get('sale'), row, options());
    expect(paid()).toEqual(points.map(() => 32));
    expect(get('sale').appliedDisChoices).toEqual(['a', 'b']);
});
