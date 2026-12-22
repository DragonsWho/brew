// @vitest-environment happy-dom
// Ready prices of the palette (lab flag quick-prices).
import { beforeEach, expect, it } from 'vitest';
import { app, pointTypeMap } from '$core/store/state/app.svelte';
import { addPrice, canReprice, changePrice, dropPrice, editWords, putPrice, repriceScore } from '$lib/store/editor/objects';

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

it('name and price words: only what repeated them follows', () => {
    point('g', 'Gold', { beforeText: 'Gold: ' }); point('r', 'Rest', { beforeText: 'Remaining:' });
    const obj = card(), own = addPrice(obj, 'g', 1), cost = addPrice(obj, 'g', 5), gain = addPrice(obj, 'g', -2);
    own.afterText = '';
    app.rows = [{ objects: [obj] }] as any;
    const words = editWords(app.pointTypes[0]);
    words.rename('');
    words.rename('Coins');
    expect(app.pointTypes[0].beforeText).toBe('Coins: ');
    expect([read(app.rows[0].objects[0].scores[0]), read(app.rows[0].objects[0].scores[1]), read(app.rows[0].objects[0].scores[2])]).toEqual([['Cost:', 1, ''], ['Cost:', 5, 'Coins'], ['Gain:', -2, 'Coins']]);
    words.setAfter('');
    words.setAfter('gp');
    expect(app.rows[0].objects[0].scores.map(read)).toEqual([['Cost:', 1, ''], ['Cost:', 5, 'gp'], ['Gain:', -2, 'gp']]);
    editWords(app.pointTypes[0]).setBefore('Pay');
    expect(app.rows[0].objects[0].scores.map(read)).toEqual([['Pay', 1, ''], ['Pay', 5, 'gp'], ['Pay', -2, 'gp']]);
    const rest = editWords(app.pointTypes[1]);
    rest.rename('Other');
    expect([rest.barHasName, app.pointTypes[1].beforeText]).toEqual([false, 'Remaining:']);
    void [cost, gain];
});

it('a selected choice keeps its points right while its price changes', () => {
    point('g', 'Gold', { startingSum: 100 }); point('m', 'Mana', { startingSum: 10 });
    const sums = () => app.pointTypes.map((p) => p.startingSum);
    const obj = { ...card(), isActive: true };
    const score = putPrice(obj, 'g', 5);
    expect(sums()).toEqual([95, 10]);
    repriceScore(obj, score, -7);
    expect(sums()).toEqual([107, 10]);
    repriceScore(obj, score, 3, 'm');
    expect(sums()).toEqual([100, 7]);
    dropPrice(obj, score);
    expect([sums(), obj.scores]).toEqual([[100, 10], []]);

    const many = { ...card(), isActive: true, isSelectableMultiple: true, isMultipleUseVariable: true, multipleUseVariable: 3 };
    const each = putPrice(many, 'g', 2);
    expect(sums()).toEqual([94, 10]);
    each.multiplyByTimes = true; // 1 + 2 + 3 times
    app.pointTypes[0].startingSum = 100 - 12;
    repriceScore(many, each, 1);
    expect(sums()).toEqual([94, 10]);
    expect([canReprice(many, each), canReprice({ ...many, multipleUseVariable: -1 }, each), canReprice(obj, { ...each, discounts: [{}] } as any)]).toEqual([true, false, false]);
});

it('a choice that is not selected takes nothing', () => {
    point('g', 'Gold', { startingSum: 100 });
    const obj = card(), score = putPrice(obj, 'g', 5);
    repriceScore(obj, score, 9);
    expect([app.pointTypes[0].startingSum, score.value, score.isActive]).toEqual([100, 9, undefined]);
});
