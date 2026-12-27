// @vitest-environment happy-dom
// Point types change places.
import { beforeEach, describe, expect, it } from 'vitest';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { movePoint, movePointBeside } from '$lib/store/editor/objects';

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

describe('order of points', () => {
  const order = () => app.pointTypes.map(({ id }) => id).join();
  it('moves to a place and beside another', () => {
    movePoint(app.pointTypes[1], 0);
    expect(order()).toBe('karma,coins,mana');
    movePointBeside(app.pointTypes[0], app.pointTypes[2], true);
    expect(order()).toBe('coins,mana,karma');
    movePointBeside(app.pointTypes[2], app.pointTypes[0], false);
    expect(order()).toBe('karma,coins,mana');
  });
});
