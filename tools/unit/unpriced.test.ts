// @vitest-environment happy-dom
// A sale without a price to change is found.
import { beforeEach, describe, expect, it } from 'vitest';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { unpriced } from '$lib/store/editor/unpriced';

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

describe('unpriced', () => {
  it('names the target cards without a price in the points of the sale', () => {
    expect(unpriced(card('sale'))).toEqual(['“warrior”']);
    card('sale').discountPointTypes = ['karma'];
    expect(unpriced(card('sale'))).toEqual(['“warrior”', '“plain”']);
    card('sale').discountPointTypes = [];
    card('warrior').scores.push(price('coins', 0));
    expect(unpriced(card('sale'))).toEqual([]);
  });
  it('of a group or a row only speaks if no card there has one', () => {
    Object.assign(card('sale'), { isDisChoices: false, discountGroups: ['g'] });
    expect(unpriced(card('sale'))).toEqual(['“Fighters”']);
    Object.assign(card('sale'), { isDisChoices: true, discountRows: ['r'], discountChoices: ['warrior'] });
    expect(unpriced(card('sale'))).toEqual([]);
  });
});
