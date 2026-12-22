// @vitest-environment happy-dom
// "Multiply / divide / set point type" (known-issues #24): whatever the order, deselecting everything gives the points back.
import { beforeEach, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp, pointTypeMap } from '$core/store/state/app.svelte';
import { deselectObject, selectObject } from '$core/store/engine/select';
import { prng } from '../engine/random-game.mjs';

const START: Record<string, number> = { a: 17, b: 40 };
const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const cost = (id: string, value: number) => ({ id, idx: `${id}${value}`, value, type: '', requireds: [] });
const sums = () => Object.fromEntries(Object.keys(START).map((id) => [id, pointTypeMap.get(id)!.startingSum]));
const toggle = (id: string) => {
    const c = choiceMap.get(id)!.choice;
    return (c.isActive ? deselectObject : selectObject)(c, app.rows[0], { linkedObjects: [] } as any);
};

beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
        pointTypes: Object.entries(START).map(([id, sum]) => ({ id, name: id, startingSum: sum, initValue: sum })),
        rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects: [
            choice('double', { multiplyPointtypeIsOn: true, pointTypeToMultiply: ['a', 'b'], multiplyWithThis: 2 }),
            choice('tripleB', { multiplyPointtypeIsOn: true, pointTypeToMultiply: ['b'], multiplyWithThis: 3 }),
            choice('halveB', { dividePointtypeIsOn: true, pointTypeToDivide: ['b'], divideWithThis: 2 }),
            choice('byZero', { dividePointtypeIsOn: true, pointTypeToDivide: ['a'], divideWithThis: 0 }),
            choice('setA', { setPointtypeIsOn: true, pointTypeToSet: ['a'], setWithThis: '10' }),
            choice('both', { multiplyPointtypeIsOn: true, pointTypeToMultiply: ['a'], multiplyWithThis: 2, dividePointtypeIsOn: true, pointTypeToDivide: ['b', 'a'], divideWithThis: 3 }),
            choice('buyA', { scores: [cost('a', 4)] }),
            choice('buyB', { scores: [cost('b', 7)] }),
        ] }],
    } as any);
});

it('undoes a modifier of several point types while a later one has fewer', async () => {
    await toggle('double');
    await toggle('tripleB');
    expect(sums()).toEqual({ a: 34, b: 240 });
    await toggle('double');
    expect(sums()).toEqual({ a: 17, b: 120 });
});

it('keeps what was bought after "set"', async () => {
    await toggle('setA');
    await toggle('buyA');
    expect(sums().a).toBe(6);
    await toggle('setA');
    expect(sums().a).toBe(13);
});

it('does not divide by zero', async () => {
    await toggle('byZero');
    expect(sums()).toEqual(START);
});

it('gives everything back in any order', async () => {
    const rnd = prng(7);
    const ids = app.rows[0].objects.map((c) => c.id);
    for (let game = 0; game < 40; game++) {
        for (let i = 0; i < 12; i++) await toggle(ids[Math.floor(rnd() * ids.length)]);
        const active = ids.filter((id) => choiceMap.get(id)!.choice.isActive).sort(() => rnd() - 0.5);
        for (const id of active) await toggle(id);
        expect(sums()).toEqual(START);
    }
});
