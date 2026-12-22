// @vitest-environment happy-dom
// Ready prices of the palette (lab flag quick-prices).
import { beforeEach, expect, it } from 'vitest';
import { app, pointTypeMap } from '$core/store/state/app.svelte';
import { addPrice, changePrice } from '$lib/store/editor/objects';

const card = (): any => ({ id: 'a', scores: [] });
const read = (s: any) => [s.beforeText, s.value, s.afterText];
const point = (id: string, name: string, more = {}) => {
    app.pointTypes.push({ id, name, startingSum: 0, initValue: 0, activatedId: '', beforeText: '', afterText: '', ...more });
    pointTypeMap.set(id, app.pointTypes[app.pointTypes.length - 1]);
};
beforeEach(() => { app.pointTypes = []; pointTypeMap.clear(); });

it('makes the first point type when there is none', () => {
    const score = addPrice(card(), undefined, 5);
    expect(app.pointTypes).toHaveLength(1);
    expect(score.id).toBe(app.pointTypes[0].id);
    expect(read(score)).toEqual(['Cost:', 5, 'Points']);
});

it('lets the words follow the sign and the point type, but not words of the author', () => {
    point('g', 'Gold'); point('m', 'Mana'); point('s', 'Soul', { plussOrMinusAdded: true });
    const score = addPrice(card(), 'g', 5);
    changePrice(score, -3);
    expect(read(score)).toEqual(['Gain:', -3, 'Gold']);
    changePrice(score, -3, 'm');
    expect(read(score)).toEqual(['Gain:', -3, 'Mana']);
    changePrice(score, 2.7, 's');
    expect([score.id, ...read(score)]).toEqual(['s', '', 2, 'Soul']);
    score.afterText = 'souls of the damned';
    changePrice(score, 4, 'g');
    expect(read(score)).toEqual(['Cost:', 4, 'souls of the damned']);
});
