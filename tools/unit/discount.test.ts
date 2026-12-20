// @vitest-environment happy-dom
// Characterisation of the pure discount math (core/store/engine/discount.ts) as it is today.
import { describe, expect, it } from 'vitest';
import { calcStackDiscount, expDiscount } from '$core/store/engine/discount';
import { ACTIVE, INACTIVE } from '$core/store/constants';

describe('calcStackDiscount (operator 1 − 2 + 3 × 4 ÷ 5 set)', () => {
    it('each operator', () => {
        expect([1, 2, 3, 4, 5].map((o) => calcStackDiscount(10, String(o), 4))).toEqual([6, 14, 40, 2.5, 4]);
    });
    it('unknown or empty operator keeps the value; ÷0 is not guarded (today)', () => {
        expect(calcStackDiscount(10)).toBe(10);
        expect(calcStackDiscount(10, '9', 3)).toBe(10);
        expect(calcStackDiscount(10, '4', 0)).toBe(Infinity);
    });
});

describe('expDiscount', () => {
    const score = (discounts: any[]) => ({ value: 10, discounts }) as any;
    it('applies ACTIVE discounts in order, skips the rest, floors unless allowFloat', () => {
        const s = score([
            { state: ACTIVE, operator: '3', value: 0.5 },
            { state: INACTIVE, operator: '5', value: 99 },
            { state: ACTIVE, operator: '1', value: 0.5 },
        ]);
        expDiscount({ allowFloat: false } as any, s);
        expect(s.discountScore).toBe(4);
        expDiscount({ allowFloat: true } as any, s);
        expect(s.discountScore).toBe(4.5);
    });
    it("known-issues #7: low limit is lost when a later discount follows", () => {
        const s = score([
            { state: ACTIVE, operator: '1', value: 15, useLowLimit: true, lowLimit: 0 },
            { state: ACTIVE, operator: '2', value: 3 },
        ]);
        expDiscount({ allowFloat: true } as any, s);
        expect(s.discountScore).toBe(-2);
    });
    it('no discounts: untouched', () => {
        const s = { value: 10 } as any;
        expDiscount({} as any, s);
        expect(s.discountScore).toBeUndefined();
    });
});
