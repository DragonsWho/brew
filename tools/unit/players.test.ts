// @vitest-environment happy-dom
// The answer of an AI that has thought up players, and why a card could not be had, in words.
import { beforeEach, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, defaultApp } from '$core/store/state/app.svelte';
import { playersTask, readPlayers, whyNot } from '$lib/store/editor/players.svelte';
import { renameRefs } from '$lib/store/editor/refs';

const card = (id: string, title: string) => ({ id, title, text: '', addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0 });
beforeEach(() => initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'g', name: 'Gold', startingSum: 20, initValue: 20 }],
    rows: [{ id: 'race', title: 'Race', titleText: '', requireds: [], allowedChoices: 1, currentChoices: 0, objects: [card('elf', 'Elf'), card('o1', 'Orc'), card('x2', 'Twice x2')] }] } as any));

it('reads ids, titles and counts, and keeps what is no card apart', () => {
    const [one, two] = readPlayers('Here: {"builds":[{"name":"A","who":"w","said":"s","cards":["[elf]","Orc x3","dragon","x2",7]},{"cards":["elf"]},{"name":"nothing","cards":["dragon"]}]} Bye');
    expect(one).toEqual({ name: 'A', who: 'w', said: 's', picks: [{ id: 'elf', uses: 1 }, { id: 'o1', uses: 3 }, { id: 'x2', uses: 1 }], unknown: ['dragon', '7'] });
    expect(two.name).toBe('Player 2');
    expect(() => readPlayers('{"builds":[{"cards":["dragon"]}]}')).toThrow('None of its builds');
    expect(() => readPlayers('{"changes":[]}')).toThrow('no list "builds"');
    expect(playersTask('Only children.', { texts: 'none' })).toMatch(/Only children\.[^]*\[elf\] \*\*Elf\*\*/);
});
it('says why not', () => {
    expect(whyNot({ id: 'elf', how: 'dear', point: 'g', price: 5, left: 2 })).toBe('costs 5 Gold, 2 left');
    expect(whyNot({ id: 'elf', how: 'needs', by: ['+o1', '-elf'] })).toBe('needs “Orc”, not with “Elf”');
    expect(whyNot({ id: 'elf', how: 'row', by: ['+o1'] })).toBe('its section is closed: needs “Orc”');
});
it('follows a renamed card', () => {
    app.editorPlayers = readPlayers('{"builds":[{"cards":["elf"]}]}');
    renameRefs(app, { choice: new Map([['elf', 'high-elf']]) });
    expect((app.editorPlayers as any)[0].picks[0].id).toBe('high-elf');
});
