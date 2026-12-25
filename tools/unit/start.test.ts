// @vitest-environment happy-dom
// "Taken at the start of the game" (isTakenAtStart).
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { activatedMap, choiceMap, defaultApp, pointTypeMap } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { loadActivated } from '$core/store/engine/load-build';
import { deselectObject, selectedOneMore, selectObject } from '$core/store/engine/select';
import { wordDialog } from '$core/store/state/ui.svelte';

const START = { isTakenAtStart: true };
const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const needs = (id: string) => [{ required: true, type: 'id', reqId: id, requireds: [], orRequired: [] }];
const load = (objects: any[], activated: string[] = []) => initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', activated,
    pointTypes: [{ id: 'p', name: 'p', startingSum: 100, initValue: 100 }],
    rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects }] } as any);
const taken = () => [...activatedMap.keys()].sort().join(' ');
const of = (id: string) => [choiceMap.get(id)!.choice, choiceMap.get(id)!.row, { linkedObjects: [] } as any] as const;

it('is taken when the game opens and again after "clear", the rest goes', async () => {
    await load([choice('a', { ...START, scores: [{ id: 'p', idx: 'i', value: 10, type: '', requireds: [] }] }), choice('b')]);
    expect([taken(), pointTypeMap.get('p')!.startingSum]).toEqual(['a', 90]);
    await selectObject(...of('b'));
    await deselectObject(...of('a'));
    expect([taken(), pointTypeMap.get('p')!.startingSum]).toEqual(['b', 100]);
    await cleanActivated();
    expect([taken(), pointTypeMap.get('p')!.startingSum]).toEqual(['a', 90]);
});
it('is not taken twice when the file already has it', async () => {
    await load([choice('a', { ...START, scores: [{ id: 'p', idx: 'i', value: 10, type: '', requireds: [] }] })], ['a']);
    expect([taken(), pointTypeMap.get('p')!.startingSum]).toEqual(['a', 90]);
});
it('stays away in a build without it', async () => {
    await load([choice('a', START), choice('b')]);
    await loadActivated('b');
    expect(taken()).toBe('b');
});
it('survives a card that clears everything', async () => {
    await load([choice('a', START), choice('b'), choice('clear', { cleanACtivatedOnSelect: true })]);
    await selectObject(...of('b'));
    await selectObject(...of('clear'));
    expect(taken()).toBe('a');
});
it('one opens the way for another, whatever their order; what cannot be taken waits', async () => {
    await load([choice('b', { ...START, requireds: needs('a') }), choice('a', START), choice('c', { ...START, requireds: needs('x') }), choice('x')]);
    expect(taken()).toBe('a b');
});
it('a card with a counter begins with one', async () => {
    await load([choice('a', { ...START, isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: 5, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0 })]);
    await selectedOneMore(...of('a'));
    expect(of('a')[0].multipleUseVariable).toBe(2);
    await cleanActivated();
    expect(of('a')[0].multipleUseVariable).toBe(1);
});
it('takes other cards along, a part takes its card, and nothing is asked', async () => {
    await load([choice('a', { ...START, activateOtherChoice: true, activateThisChoice: 'b' }), choice('b'), choice('ask', { ...START, confirmIsOn: true }),
        choice('c', { addons: [{ ...choice('part', START), parentId: 'c', isSelectable: true }] })]);
    expect(taken()).toBe('a ask b c part');
    expect(wordDialog.currentDialog).toBe('none');
});
