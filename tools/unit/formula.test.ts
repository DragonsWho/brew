// @vitest-environment happy-dom
// Formulas of authors: what @antv/expr misreads is written so that it reads it (known-issues #8, #43).
import { expect, it } from 'vitest';
import { evalFormula } from '$core/store/engine/formula';

it('a minus right before a number takes away', () => {
    expect(['10-5', '10 -5', '(10-5)*2', '10--5', '10-5-3', '-5+10', '2*-3', '10 - 5', '1.5-0.5'].map(evalFormula)).toEqual([5, 5, 10, 15, 2, 5, -6, 5, 1]);
});
it('text in quotes stays, == compares', () => {
    expect(['"a-1" == "a-1"', '3-1 == 2', '3-1 != 2'].map(evalFormula)).toEqual([true, true, false]);
});
