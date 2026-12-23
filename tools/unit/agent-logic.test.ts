// @vitest-environment happy-dom
// The rules of a game for the author's AI, and its answer as changes.
import { beforeEach, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { selectObject } from '$core/store/engine/select';
import { gameText, logicTask, readAnswer, sayPrices } from '$lib/store/editor/agent-logic';
import { addPrice } from '$lib/store/editor/objects';
import { newRequirement } from '$lib/store/editor/requirements';
import { addCase, priceSet } from '$lib/store/editor/price-cases';
import { remember } from '$lib/store/editor/deeds';

const card = (id: string, title: string, more = {}) => ({ id, title, text: `<p>About ${title} &amp; more</p>`, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const row = (id: string, title: string, objects: any[]) => ({ id, title, titleText: '', template: 2, objectWidth: 'col-md-4', requireds: [], allowedChoices: 0, currentChoices: 0, objects });
beforeEach(async () => {
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'g', name: 'Gold', startingSum: 20, initValue: 20, activatedId: '', beforeText: '', afterText: '' }],
        rows: [row('race', 'Race', [card('elf', 'Elf'), card('orc', 'Orc')]), row('gear', 'Gear', [card('bow', 'Long <b>bow</b>', { activateOtherChoice: true, activateThisChoice: 'orc' }), card('axe', 'Axe')])] } as any);
    app.rows[0].allowedChoices = 1;
    addPrice(get('bow'), 'g', 5);
    addPrice(get('orc'), 'g', -3);
    addCase(get('bow'), priceSet(get('bow'), get('bow').scores[0])!, [newRequirement('id', { reqId: 'elf' })]).value = 2;
    get('axe').requireds.push(newRequirement('id', { reqId: 'elf', required: false }));
    remember(get('axe'), 'has an axe');
});
const get = (id: string): any => choiceMap.get(id)!.choice;
const read = (changes: any[], notes = '') => readAnswer('Here you are:\n```json\n' + JSON.stringify({ notes, changes }) + '\n```');

it('says the game in words', () => {
    const text = gameText({ texts: 'short', notes: ['Nobody takes “Axe”'] });
    expect(sayPrices(get('bow'))).toBe('costs 5 Gold (2 when "Elf")');
    expect(text).toContain('- Gold: starts with 20');
    expect(text).toContain('## Row [race] Race\nthe player takes at most 1');
    expect(text).toContain('- [orc] **Orc** – gives 3 Gold\n  About Orc & more');
    expect(text).toContain('- [bow] **Long bow** – costs 5 Gold (2 when "Elf") | when taken: takes "Orc"');
    expect(text).toContain('- [axe] **Axe** – needs not "Elf" | when taken: remembers "has an axe"');
    expect(text).toContain('- Nobody takes “Axe”');
    expect(gameText({ texts: 'none' })).not.toContain('About');
    expect(gameText({ texts: 'none', rows: [app.rows[1]] })).not.toContain('[race]');
    expect(logicTask('Find holes', { texts: 'none' })).toContain('What I want from you: Find holes');
});

it('reads changes and makes them', async () => {
    await selectObject(get('bow'), app.rows[1], { linkedObjects: [] } as any);
    expect(app.pointTypes[0].startingSum).toBe(18);
    const { notes, changes } = read([
        { card: 'bow', price: { gold: 7 }, why: 'too cheap' }, { card: 'Axe', price: { Gold: 4 }, needs: '"Orc"\nGold >= 2' }, { card: 'elf', title: 'Elf <3', text: 'One\nTwo' },
        { row: 'Race', takes: 2 }, { points: 'g', start: 25 }, { add: 'gear', title: 'Net', text: 'A net.', price: { Gold: 1 }, needs: 'not "Axe"' },
        { card: 'bow', price: { Gold: 5 } },
    ], 'Fine.');
    expect(notes).toBe('Fine.');
    expect(changes.map(({ where, what, before, after, problem }) => [where, what, before, after, problem])).toEqual([
        ['Long bow', 'price', 'costs 5 Gold', 'costs 7 Gold', undefined], ['Axe', 'price', '', 'costs 4 Gold', undefined], ['Axe', 'needs', 'not "Elf"', '"Orc"; Gold >= 2', undefined],
        ['Elf', 'title', 'Elf', 'Elf <3', undefined], ['Elf', 'text', 'About Elf & more', 'One\nTwo', undefined], ['Race', 'the player takes', 'at most 1', 'at most 2', undefined],
        ['Gold', 'at the start', '20', '25', undefined], ['Gear', 'new card', '', '“Net” – costs 1 Gold – needs not "Axe" – A net.', undefined],
    ]);
    for (const { make } of changes) make();
    expect([sayPrices(get('bow')), sayPrices(get('axe')), get('axe').requireds.length, app.rows[0].allowedChoices]).toEqual(['costs 7 Gold (2 when "elf")', 'costs 4 Gold', 2, 2]);
    expect([get('elf').title, get('elf').text]).toEqual(['Elf &lt;3', 'One<br>Two']);
    const net = app.rows[1].objects.at(-1)!;
    expect([net.title, sayPrices(net), net.requireds[0].reqId, choiceMap.has(net.id)]).toEqual(['Net', 'costs 1 Gold', 'axe', true]);
    // The bow is taken: it has paid the difference, and the new start is there.
    expect(app.pointTypes[0].startingSum).toBe(25 - 7 + 3);
});

it('says what it cannot do, and never throws half way', () => {
    addPrice(get('elf'), 'g', 1);
    addPrice(get('elf'), 'g', 2);
    const { changes } = read([{ card: 'dragon', price: { Gold: 1 } }, { card: 'orc', price: { Silver: 1 } }, { card: 'orc', needs: '"Dragon"' }, { card: 'elf', price: { Gold: 3 } }, { row: 'x', takes: 1 }, null, { card: 'orc', price: { Gold: 'much' } }]);
    expect(changes).toHaveLength(6);
    expect(changes.every(({ problem }) => problem)).toBe(true);
    expect(() => readAnswer('Sorry, I cannot.')).toThrow(/no \{/);
    expect(() => readAnswer('{"changes": [}')).toThrow(/broken/);
    expect(() => readAnswer('{"notes": ""}')).toThrow(/changes/);
});
