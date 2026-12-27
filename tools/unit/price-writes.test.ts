// @vitest-environment happy-dom
// All settings writes prices like the price window does.
import { beforeEach, describe, expect, it } from 'vitest';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { writePrice } from '$lib/store/editor/objects';

const point = (id: string) => ({ id, name: id, startingSum: 10, initValue: 10, activatedId: '', beforeText: `${id}:`, afterText: '' });
const choice = (id: string, more = {}) => ({ id, title: id, text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
const price = (id: string, value: number, more = {}) => ({ id, value, idx: `s-${id}-${value}`, beforeText: 'Cost:', afterText: id, showScore: true, requireds: [], ...more });
const card = (id: string) => choiceMap.get(id)!.choice as any;

beforeEach(async () => {
  await initializeApp({
    ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', defaultBeforePoint: 'Cost:',
    pointTypes: [point('coins'), point('karma'), point('mana')],
    groups: [{ id: 'g', name: 'Fighters', elements: ['warrior'], rowElements: [] }],
    rows: [{ id: 'r', title: 'Row', requireds: [], objects: [
      choice('plain', { scores: [price('coins', 2)] }),
      choice('own', { scores: [price('coins', 3, { beforeText: 'Pay', afterText: 'gold' })] }),
      choice('warrior'),
      choice('sale', { discountOther: true, isDisChoices: true, discountChoices: ['warrior', 'plain'], discountPointTypes: ['coins'] }),
    ] }],
  } as any);
});

describe('writePrice', () => {
  it('swaps the default words with the sign, both ways', () => {
    const score = card('plain').scores[0];
    writePrice(card('plain'), score, { value: -2 });
    expect([score.value, score.beforeText]).toEqual([-2, 'Gain:']);
    writePrice(card('plain'), score, { value: 4 });
    expect([score.value, score.beforeText]).toEqual([4, 'Cost:']);
  });
  it('keeps the words of the author', () => {
    const score = card('own').scores[0];
    writePrice(card('own'), score, { value: -3, id: 'karma' });
    expect([score.id, score.beforeText, score.afterText]).toEqual(['karma', 'Pay', 'gold']);
  });
  it('charges a taken card the difference', () => {
    const c = card('plain');
    c.isActive = true;
    c.scores[0].isActive = true;
    writePrice(c, c.scores[0], { value: -2 });
    expect(app.pointTypes[0].startingSum).toBe(14);
  });
});
