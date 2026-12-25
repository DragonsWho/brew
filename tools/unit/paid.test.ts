// @vitest-environment happy-dom
// What a card has paid comes back when it is given back, whatever its price is by then (known-issues #46-48).
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp, pointTypeMap } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { deselectObject, selectedOneLess, selectedOneMore, selectObject } from '$core/store/engine/select';
import { repriceScore } from '$lib/store/editor/objects';

const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const price = (value: number, more = {}) => ({ id: 'p', idx: 'i', value, type: '', requireds: [], ...more });
const TIMES = { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: 5, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0 };
const sale = (value: number, more = {}) => ({ discountOther: true, isDisChoices: true, discountChoices: ['x'], discountRows: [], discountGroups: [], discountPointTypes: [], discountOperator: '1', discountValue: value, ...more });
const load = (objects: any[], rows: any[] = [], points: any[] = []) => initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
    pointTypes: [{ id: 'p', name: 'p', startingSum: 100, initValue: 100 }, ...points],
    rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects }, ...rows] } as any);
const of = (id: string) => [choiceMap.get(id)!.choice, choiceMap.get(id)!.row, { linkedObjects: [] } as any] as const;
/** "a -b +c": a is taken, b given back, c taken once more, "_c" once less. Returns the points after each. */
async function play(steps: string) {
    const sums: number[] = [];
    for (const step of steps.split(' ')) {
        const [, how, id] = /^([-+_]?)(.+)$/.exec(step)!;
        await { '': selectObject, '-': deselectObject, '+': selectedOneMore, _: selectedOneLess }[how]!(...of(id));
        sums.push(pointTypeMap.get('p')!.startingSum);
    }
    return sums;
}

it.each([['stackable', true, 94], ['the best one', false, 94]])('a discount given back before the purchase does not count: %s', async (_, stackableDiscount, left) => {
    await load([choice('d3', sale(3, { stackableDiscount })), choice('d4', sale(4, { stackableDiscount })), choice('x', { scores: [price(10)] })]);
    expect((await play('d3 d4 -d3 x -x')).slice(-2)).toEqual([left, 100]);
    expect((await play('d3 -d4 x -x')).slice(-2)).toEqual([93, 100]);
});
it('a price that is not recalculated comes back whole after a later discount', async () => {
    await load([choice('d', sale(4)), choice('x', { scores: [price(10, { isNotRecalculatable: true })] })]);
    expect(await play('x d -x x')).toEqual([90, 90, 100, 94]);
});
it('a card that discounts another and gives it back', async () => {
    await load([choice('d', sale(4, { deactivateOtherChoice: true, deactivateThisChoice: 'x' })), choice('x', { scores: [price(10)] })]);
    expect(await play('x d -d')).toEqual([90, 100, 100]);
});
it('a fraction of points without fractions', async () => {
    await load([choice('d', sale(2.5)), choice('x', { scores: [price(10.7)] })]);
    expect(await play('x d -d -x')).toEqual([90, 92, 90, 100]);
});
it('a discounted formula', async () => {
    await load([choice('d', sale(2)), choice('k', { scores: [price(6)] }), choice('x', { scores: [price(0, { useExpression: true, expValue: '{p} / 10' })] })]);
    expect((await play('d x k -x -k')).at(-1)).toBe(100);
});
it('each use of a random price gives back what it has cost', async () => {
    await load([choice('x', { ...TIMES, scores: [price(0, { isRandom: true, minValue: 1, maxValue: 50 })] })]);
    const [a, b, c, ...back] = await play('+x +x +x _x _x _x');
    expect(new Set([100 - a, a - b, b - c]).size).toBeGreaterThan(1);
    expect(back).toEqual([b, a, 100]);
});
it('a price that opens once more while the card goes', async () => {
    // y goes with x, and without y the second price of x would be due.
    await load([choice('x', { activateOtherChoice: true, activateThisChoice: 'y', scores: [price(5, { idx: 'a' }), price(7, { idx: 'b', requireds: [{ required: false, type: 'id', reqId: 'y', requireds: [], orRequired: [] }] })] }), choice('y')]);
    const steps = await play('x -x x -x');
    expect([steps[1], steps[3]]).toEqual([100, 100]);
});
it('a price changed by the author while the card is taken', async () => {
    await load([choice('x', { scores: [price(10)] })]);
    await play('x');
    const [x] = of('x');
    repriceScore(x as any, x.scores[0], 25);
    expect(pointTypeMap.get('p')!.startingSum).toBe(75);
    expect(await play('-x')).toEqual([100]);
});
it('"clear" takes back the places of every use', async () => {
    await load([choice('x', { ...TIMES, addToAllowChoice: true, idOfAllowChoice: ['r2'], numbAddToAllowChoice: 1 })], [{ id: 'r2', title: '', requireds: [], allowedChoices: 1, currentChoices: 0, objects: [choice('z')] }]);
    await play('+x +x +x');
    expect(app.rows[1].allowedChoices).toBe(4);
    await cleanActivated();
    expect(app.rows[1].allowedChoices).toBe(1);
});
// The card costs what is left of q; "more" raises that by 20.
const half = sale(0.5, { discountOperator: '3' }), more20 = [{ id: 'q', idx: 'm', value: -20, type: '', requireds: [] }];
const byFormula = async (more = {}, discount: object = half) => {
    await load([choice('d', discount), choice('more', { scores: more20 }), choice('x', { ...more, scores: [price(0, { useExpression: true, expValue: '{q}' })] })], [], [{ id: 'q', name: 'q', startingSum: 20, initValue: 20 }]);
};
it('a discount by half on a price by formula that changes later (known-issues #49)', async () => {
    await byFormula();
    expect(await play('d x more -more -x')).toEqual([100, 90, 80, 90, 100]);
    await byFormula(TIMES);
    expect(await play('d +x +x more -more _x _x')).toEqual([100, 90, 80, 60, 80, 90, 100]);
});
it('a formula as it is now, though the discount came or went in between', async () => {
    await byFormula();
    expect(await play('x d more -d -x')).toEqual([80, 90, 80, 60, 100]);
});
