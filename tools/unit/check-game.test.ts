// @vitest-environment happy-dom
// What the editor finds in a game before it is given to players. It must not cry wolf.
import { beforeEach, expect, it } from 'vitest';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { checkGame } from '$lib/store/editor/check-game';
import { readRules } from '$lib/store/editor/rule-text';

const choice = (id: string) => ({ id, title: id.toUpperCase(), text: '', image: '', addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [] });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', rows: [
        { id: 'one', title: 'One', allowedChoices: 1, currentChoices: 0, requireds: [], objects: ['a', 'b'].map(choice) },
        { id: 'many', title: 'Many', allowedChoices: 0, currentChoices: 0, requireds: [], objects: ['c', 'd', 'e'].map(choice) }] });
});
const card = (id: string) => choiceMap.get(id)!.choice as any;
const ask = (id: string, rules: string) => card(id).requireds.push(...readRules(rules));
const found = () => checkGame().map(({ id, text }) => `${id}: ${text}`);

it('a game that can be played has no problems', () => {
    ask('c', '"A" or "B"\nnot "D"');
    ask('d', 'not "C"');
    ask('e', '"C"\nif "B": "A"');
    expect(found()).toEqual([]);
});
it('circles, bans and full rows', () => {
    ask('c', '"D"');
    ask('d', '"E"');
    ask('e', '"C"');
    expect(found()[0]).toBe('c: It needs “E”, which needs this card');
    for (const id of 'cde') card(id).requireds.length = 0;
    ask('c', '"A"\nnot "A"');
    expect(found()).toEqual(['c: It needs “A” and forbids it']);
    card('c').requireds.length = 0;
    // Asked only when a card is taken: "not itself" hides a button after its click, and D can come before A.
    ask('c', '"A" and "D"\nnot "C"');
    ask('d', 'not "A"');
    expect(found()).toEqual([]);
    card('c').requireds.length = card('d').requireds.length = 0;
    ask('c', '"A"\n"B"');
    expect(found()).toEqual(['c: It needs 2 from “One”, where only 1 can be taken']);
    // Another card makes room in that row, or takes one of the two.
    Object.assign(card('e'), { addToAllowChoice: true, idOfAllowChoice: ['one'], numbAddToAllowChoice: 1 });
    expect(found()).toEqual([]);
});
it('what an effect takes needs no click', () => {
    ask('c', '"C"'.replace('C', 'D'));
    ask('d', '"C"');
    Object.assign(card('e'), { activateOtherChoice: true, activateThisChoice: 'c' });
    expect(found()).toEqual([]);
});
it('names of what was deleted, empty cards, pictures of other sites', () => {
    ask('c', '"A"');
    card('c').requireds[0].reqId = 'nobody';
    card('d').title = '<p> </p>';
    card('e').image = 'https://example.com/a.png';
    expect(found()).toEqual(['c: Nobody can take it: it needs “nobody”, and there is no such card', 'd: Empty', 'e: Its picture is on another site']);
});
it('empty places and lost names in "any of these" are no harm while another one is there', () => {
    ask('c', '"A" or "B"');
    const [any] = card('c').requireds;
    any.orRequireds[1].reqId = '';
    expect(found()).toEqual([]);
    any.orRequireds[0].reqId = 'nobody';
    expect(found()).toEqual(['c: Nobody can take it: it needs “nobody”, and there is no such card']);
    any.required = false;
    expect(found()).toEqual([]);
});
it('one closed card closes what needs it, and a closed section its cards', () => {
    ask('a', '"B"');
    card('a').requireds[0].reqId = 'nobody';
    ask('c', '"A"');
    ask('d', '"C" or "E"');
    expect(found()).toEqual(['a: Nobody can take it: it needs “nobody”, and there is no such card', 'c: Nobody can take it: it needs “A”, which nobody can take']);
    // Another card takes it without asking for its rules: no word about it.
    Object.assign(card('e'), { activateOtherChoice: true, activateThisChoice: 'a' });
    expect(found()).toEqual([]);
    card('e').activateThisChoice = '';
    app.rows[1].requireds.push(...readRules('"A"'));
    expect(found().at(-1)).toBe('many: Players never see this section: it needs “A”, which nobody can take');
});
it('prices nobody can pay, effects that point nowhere', async () => {
    const score = (value: number) => ({ id: 'g', idx: `${value}`, value, type: '', requireds: [] });
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'g', name: 'Gold', startingSum: 5, initValue: 5, belowZeroNotAllowed: true }],
        rows: [{ id: 'r', title: 'R', allowedChoices: 0, currentChoices: 0, requireds: [], objects: [{ ...choice('a'), scores: [score(-3)] }, { ...choice('b'), scores: [score(8)] }, { ...choice('c'), scores: [score(9)] }, choice('d')] }] } as any);
    Object.assign(card('d'), { deactivateOtherChoice: true, deactivateThisChoice: 'a,nobody/ON#2' });
    expect(found()).toEqual(['c: Nobody can pay for it: it costs 9 Gold, and with every card that gives some there are 8', 'd: It drops “nobody”, and there is no such card']);
    app.pointTypes[0].belowZeroNotAllowed = false;
    expect(found()).toHaveLength(1);
});
