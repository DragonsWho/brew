// @vitest-environment happy-dom
// updateCount looks at every discount of a used score, also when there are more uses than discounts (known-issues #22).
import { expect, it } from 'vitest';
import { ACTIVE, INACTIVE } from '$core/store/constants';
import { updateCount } from '$core/store/engine/activation';

const taker = (uses: number, states: number[]) => ({
    id: 'T', isSelectableMultiple: true, isMultipleUseVariable: true, multipleUseVariable: uses,
    scores: [{ isActiveMul: Array(uses).fill(true), discounts: states.map((state, i) => ({ id: `D${i}`, state, count: 0 })) }],
}) as any;

it('works with more uses than discounts', async () => {
    const giver = { id: 'D0', appliedDisChoices: ['T'] } as any;
    await updateCount(taker(3, [INACTIVE]), giver);
    expect(giver.appliedDisChoices).toEqual(['T']);
});

it('finds a discount that is not at the index of the use', async () => {
    const giver = { id: 'D1', appliedDisChoices: ['T'] } as any;
    await updateCount(taker(1, [INACTIVE, INACTIVE]), giver);
    expect(giver.appliedDisChoices).toEqual(['T']);
    await updateCount(taker(1, [INACTIVE, ACTIVE]), giver);
    expect(giver.appliedDisChoices).toEqual([]);
});
