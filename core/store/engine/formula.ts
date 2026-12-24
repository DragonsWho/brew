// Author formulas ("{gold} * 2", "{point:gold} == 10"), evaluated with @antv/expr.
import { evaluate } from '@antv/expr';
import { pointTypeMap } from '../state/app.svelte';

// The library only knows === and !==; authors write == and !=, which used to fail silently (known-issues #8).
// Quoted text (word values) is left alone.
// It also reads the minus of "10-5" as the sign of a second number and drops that (known-issues #43): a minus after a value gets its space.
export function evalFormula(text: string) {
    return evaluate(text.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\d[\d.]*[eE][-+]?\d+|([=!])==?|([\w.)\]]\s*)-(?=-?[\d.])/g, (m, op, value) => (op ? `${op}==` : value ? `${value}- ` : m)));
}

// {id} -> the value from `scores` (when given), else the current value of the point type. Unknown id: throws.
export function fillFormula(text: string, scores?: { get(id: string): number | undefined }) {
    return text.replace(/\{([^{}]+)\}/g, (_, id) => {
        const value = scores?.get(id) ?? pointTypeMap.get(id)?.startingSum;
        if (typeof value === 'undefined') throw new Error(`Undefined variable: "${id}"`);
        return `${value}`;
    });
}

// Random whole step between two formulas, both ends included.
export function randomBetween(min: string, max: string, scores?: { get(id: string): number | undefined }) {
    const lo = evalFormula(fillFormula(min, scores));
    const hi = evalFormula(fillFormula(max, scores));
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}
