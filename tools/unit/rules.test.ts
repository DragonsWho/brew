// @vitest-environment happy-dom
// Requirements set by clicking choices (lab flag rules): what the clicks write, and that the engine reads it so.
import { beforeEach, expect, it } from 'vitest';
import { activatedMap, app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { checkRequirements } from '$core/store/engine/requirements';
import { getChoiceTitle } from '$core/store/text/labels';
import { addCount, addPoints, countIn, isMutual, placeOf, setOperator, sortRules, toggleChoice, type Slot } from '$lib/store/editor/requirements';

const choice = (id: string, more = {}) => ({ id, title: id.toUpperCase(), text: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'gold', name: 'Gold', startingSum: 10, beforeText: '', afterText: '', activatedId: '' }],
        rows: [{ id: 'r1', title: 'Places', requireds: [], objects: ['a', 'b', 'c', 'd'].map((id) => choice(id)) }, { id: 'r2', title: 'Me', currentChoices: 0, requireds: [], objects: [choice('me')] }] });
});
const of = (id: string) => choiceMap.get(id)!.choice as any;
const me = () => of('me');
const met = (...taken: string[]) => {
    activatedMap.clear();
    for (const id of taken) activatedMap.set(id, { multiple: 0 });
    return checkRequirements(me().requireds);
};
const read = () => { const { needs, not, any } = sortRules(me().requireds); return [needs.map((r) => r.reqId), not.map((r) => r.reqId), any.map((r) => [r.orNum, ...r.orRequireds!.map((x) => x.reqId)])]; };

it('needs: in with one click, out with another', () => {
    toggleChoice(me(), 'needs', 'a');
    toggleChoice(me(), 'needs', 'b');
    expect([read(), met('a'), met('a', 'b')]).toEqual([[['a', 'b'], [], []], false, true]);
    toggleChoice(me(), 'needs', 'a');
    toggleChoice(me(), 'needs', 'me');
    expect([read(), met('b')]).toEqual([[['b'], [], []], true]);
    expect(getChoiceTitle(me().requireds[0]).trim()).toBe('Required: B');
});

it('not with: both ways, and never needed and banned at once', () => {
    toggleChoice(me(), 'needs', 'a');
    toggleChoice(me(), 'not', 'a');
    expect([read(), of('a').requireds.map((r: any) => [r.reqId, r.required]), isMutual(me(), 'a')]).toEqual([[[], ['a'], []], [['me', false]], true]);
    expect([met(), met('a')]).toEqual([true, false]);
    expect(getChoiceTitle(me().requireds[0]).trim()).toBe('Incompatible with: A');
    toggleChoice(me(), 'needs', 'a');
    expect([read(), of('a').requireds]).toEqual([[['a'], [], []], []]);
});

it('any of: lists of their own, at least so many of each', () => {
    let slot: Slot = toggleChoice(me(), 'any', 'a');
    slot = toggleChoice(me(), slot, 'b');
    slot = toggleChoice(me(), slot, 'c');
    expect([read()[2], met(), met('b')]).toEqual([[[1, 'a', 'b', 'c']], false, true]);
    sortRules(me().requireds).any[0].orNum = 3;
    slot = toggleChoice(me(), slot, 'c');
    expect([read()[2], met('a'), met('a', 'b')]).toEqual([[[2, 'a', 'b']], false, true]);
    toggleChoice(me(), 'any', 'd');
    expect([read()[2], met('a', 'b'), met('a', 'b', 'd')]).toEqual([[[2, 'a', 'b'], [1, 'd']], false, true]);
    slot = toggleChoice(me(), toggleChoice(me(), slot, 'a'), 'b');
    expect([slot, read()[2]]).toEqual(['any', [[1, 'd']]]);
});

it('points and how many are taken', () => {
    addPoints(me(), 'gold');
    const [points] = me().requireds;
    points.reqPoints = 10;
    expect(met()).toBe(true);
    setOperator(points, '5');
    expect([met(), points.beforeText]).toEqual([false, 'Less than']);
    points.beforeText = 'My words';
    setOperator(points, '2');
    expect([met(), points.beforeText]).toEqual([true, 'My words']);

    addCount(me());
    const count = me().requireds[1];
    count.reqPoints = 2;
    expect(placeOf(count)).toBe('row:r1');
    app.rows[0].currentChoices = 1;
    expect(met()).toBe(false);
    app.rows[0].currentChoices = 2;
    expect(met()).toBe(true);
    countIn(count, 'whole');
    expect([met(), count.selRows, placeOf(count)]).toEqual([true, undefined, 'whole']);
    expect(sortRules(me().requireds)).toMatchObject({ points: [points], counts: [count], other: [] });
});

it('what a click cannot say stays as it is', () => {
    const inner = { required: true, type: 'id', reqId: 'a', requireds: [{ required: true, type: 'id', reqId: 'b', requireds: [] }], orRequired: [], orRequireds: [] };
    me().requireds.push(inner);
    toggleChoice(me(), 'needs', 'a');
    expect([sortRules(me().requireds).other.length, read()[0]]).toEqual([1, ['a']]);
    toggleChoice(me(), 'needs', 'a');
    expect(me().requireds).toEqual([inner]);
});
