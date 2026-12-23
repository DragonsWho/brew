// @vitest-environment happy-dom
// "5, but 3 with the Elf": prices that exclude each other, read and written as one.
import { beforeEach, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { deselectObject, selectObject } from '$core/store/engine/select';
import { addPrice, repriceScore } from '$lib/store/editor/objects';
import { newRequirement } from '$lib/store/editor/requirements';
import { addCase, changeCase, dropCase, moveSet, priceSet } from '$lib/store/editor/price-cases';

const needs = (id: string, required = true) => newRequirement('id', { reqId: id, required });
let sword: any, elf: any, dwarf: any, row: any;
const point = (id: string) => ({ id, name: id, startingSum: 20, initValue: 20, activatedId: '', beforeText: '', afterText: '' });
const card = (id: string) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0 });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [point('g'), point('m')],
        rows: [{ id: 'r', title: '', template: 2, objectWidth: 'col-md-4', requireds: [], allowedChoices: 0, currentChoices: 0, objects: ['sword', 'elf', 'dwarf'].map(card) }] } as any);
    row = app.rows[0];
    [sword, elf, dwarf] = ['sword', 'elf', 'dwarf'].map((id) => choiceMap.get(id)!.choice);
});
const take = (one: any) => selectObject(one, row, { linkedObjects: [] } as any), leave = (one: any) => deselectObject(one, row, { linkedObjects: [] } as any);
const sums = () => app.pointTypes.map((p) => p.startingSum);
const asks = (score: any) => score.requireds.map((r: any) => (r.required ? '' : 'not ') + (r.type === 'or' ? `(${r.orRequireds.map((x: any) => x.reqId)})` : r.reqId));

it('writes prices that exclude each other, the first case first', () => {
    const base = addPrice(sword, 'g', 5);
    expect(priceSet(sword, base)).toMatchObject({ cases: [] });
    const three = addCase(sword, priceSet(sword, base)!, [needs(elf.id)]);
    three.value = 3;
    const two = addCase(sword, priceSet(sword, base)!, [needs(dwarf.id), needs(elf.id, false)]);
    two.value = 2;
    expect(sword.scores.map(asks)).toEqual([[`not ${elf.id}`, `not (${dwarf.id},${elf.id})`], [elf.id], [dwarf.id, `not ${elf.id}`, `not ${elf.id}`]]);
    for (const score of sword.scores) {
        const set = priceSet(sword, score)!;
        expect([set.base.value, ...set.cases.map((one) => one.score.value)]).toEqual([5, 3, 2]);
        expect(set.cases[1].when).toHaveLength(2);
    }
    moveSet(sword, priceSet(sword, two)!, 'm');
    expect(sword.scores.map((s: any) => s.id)).toEqual(['m', 'm', 'm']);
    changeCase(sword, priceSet(sword, base)!, sword.scores[1], [needs(dwarf.id)]);
    expect(asks(base)[0]).toBe(`not ${dwarf.id}`);
    dropCase(sword, priceSet(sword, base)!, sword.scores[1]);
    dropCase(sword, priceSet(sword, base)!, sword.scores[1]);
    expect(sword.scores).toEqual([base]);
    expect(base.requireds).toEqual([]);
});

it('reads a pair made by hand in either order; leaves other prices alone', () => {
    const cheap = addPrice(sword, 'g', 3), full = addPrice(sword, 'g', 5);
    cheap.requireds = [needs(elf.id)];
    full.requireds = [{ ...needs(elf.id, false), showRequired: true, beforeText: 'Not with' }];
    expect(priceSet(sword, cheap)!.base).toStrictEqual(full);
    expect(priceSet(sword, full)!.cases[0].score).toStrictEqual(cheap);
    full.requireds = [needs(dwarf.id, false)];
    expect(priceSet(sword, cheap)).toBeUndefined();
    const gold = addPrice(dwarf, 'g', 1);
    gold.requireds = [needs(elf.id)];
    expect(priceSet(dwarf, gold)).toBeUndefined();
});

it('charges the case that holds, whichever card comes first, and while the card is taken', async () => {
    const base = addPrice(sword, 'g', 5);
    await take(sword);
    await take(elf);
    expect(sums()).toEqual([15, 20]);
    const three = addCase(sword, priceSet(sword, base)!, [needs(elf.id)]);
    expect(sums()).toEqual([15, 20]);
    expect([!!base.isActive, !!sword.scores[1].isActive]).toEqual([false, true]);
    repriceScore(sword, three, 3);
    expect(sums()).toEqual([17, 20]);
    await leave(elf);
    expect(sums()).toEqual([15, 20]);
    await take(elf);
    expect(sums()).toEqual([17, 20]);
    dropCase(sword, priceSet(sword, base)!, three);
    expect(sums()).toEqual([15, 20]);
    await leave(sword);
    expect(sums()).toEqual([20, 20]);
});
