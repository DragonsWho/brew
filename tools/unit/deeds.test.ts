// @vitest-environment happy-dom
// "When it is taken": the common functions of a card as phrases.
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap, groupMap } from '$core/store/state/app.svelte';
import { addDeed, canAdd, cardsOf, deedsOf, dropDeed, othersOf, setUses, toggleCard, type DeedKind } from '$lib/store/editor/deeds';

const card = (id: string, more = {}): any => ({ id, title: `<b>${id}</b>`, ...more });
beforeEach(() => {
    app.words = [];
    choiceMap.clear(); groupMap.clear();
    for (const one of [card('sword'), card('potion', { isSelectableMultiple: true })]) choiceMap.set(one.id, { choice: one, row: {} } as any);
    groupMap.set('elves', { id: 'elves', name: 'Elves', elements: [] } as any);
});

it('adds and takes off each without a trace, nothing else is touched', () => {
    for (const { kind } of canAdd(card('a'))) {
        const it = card('a', { discountOther: true, own: 1 });
        addDeed(it, kind);
        expect(deedsOf(it)).toEqual([kind]);
        dropDeed(it, kind);
        expect(it).toEqual(card('a', { discountOther: true, own: 1 }));
        expect(othersOf(it)).toEqual(['discounts other cards']);
    }
});

it('one word a card: asking and changing are one switch', () => {
    const it = card('a', { confirmIsOn: true });
    addDeed(it, 'ask');
    expect(it).toMatchObject({ customTextfieldIsOn: true, idOfTheTextfieldWord: app.words[0].id });
    expect(it.confirmIsOn).toBeUndefined();
    expect(canAdd(it).map(({ kind }) => kind)).not.toContain('word' satisfies DeedKind);
});

it('lists of cards: uses, groups, unknown ids stay', () => {
    const it = card('a', { activateOtherChoice: true, activateThisChoice: 'gone, elves,sword' }), key = 'activateThisChoice';
    expect(cardsOf(it, key).map(({ name }) => name)).toEqual(['gone', 'Elves', 'sword']);
    toggleCard(it, key, 'potion');
    setUses(it, key, 'potion', 3);
    toggleCard(it, key, 'sword');
    toggleCard(it, key, 'a');
    expect(it.activateThisChoice).toBe('gone,elves,potion/ON#3');
});
