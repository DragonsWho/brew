// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { parseScoreValues } from '$core/store/engine/load-build';

// Build-code part after the choice id: stored random score values (select.ts, *L load functions).
describe('parseScoreValues', () => {
    it('reads index:value pairs joined by /AND#', () => {
        expect([...parseScoreValues('0:5/AND#2:-3')]).toEqual([[0, 5], [2, -3]]);
    });
    it('empty string = no values', () => {
        expect(parseScoreValues('').size).toBe(0);
    });
    it('bad index skipped, bad value = 0, later duplicate wins', () => {
        expect([...parseScoreValues('x:1/AND#1:abc/AND#1:7/AND#3')]).toEqual([[1, 7], [3, 0]]);
    });
});
