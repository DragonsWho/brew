// @vitest-environment happy-dom
// "Only one of these" and memory: rules and points the editor writes for the author.
import { beforeEach, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { checkRequirements } from '$core/store/engine/requirements';
import { deselectObject, selectObject } from '$core/store/engine/select';
import { joinGroup, leaveGroup, removeChoice } from '$lib/store/editor/objects';
import { setOnlyOne, syncOnlyOnes } from '$lib/store/editor/only-one';
import { addGroup } from '$lib/store/editor/stamps';
import { memories, remember, remembered, forgetMemory } from '$lib/store/editor/deeds';
import { readMarks } from '$lib/store/editor/text-marks';

const card = (id: string) => ({ id, title: id, text: '', addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0 });
const row = (id: string, cards: string[]) => ({ id, title: id, titleText: '', template: 2, objectWidth: 'col-md-4', requireds: [], allowedChoices: 0, currentChoices: 0, objects: cards.map(card) });
beforeEach(() => initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [], groups: [], rows: [row('r', ['a', 'b']), row('s', ['c', 'd'])] } as any));
const get = (id: string): any => choiceMap.get(id)!.choice;
const take = (id: string) => selectObject(get(id), choiceMap.get(id)!.row, { linkedObjects: [] } as any);
const rules = (id: string) => get(id).requireds.map((r: any) => r.orRequireds.map((x: any) => x.reqId).join());

it('keeps one rule on each card of the group, in step with it', async () => {
    const { id } = addGroup('Races');
    for (const one of ['a', 'b', 'c']) joinGroup(get(one), 'groups', id);
    setOnlyOne(id, true);
    syncOnlyOnes();
    expect(['a', 'b', 'c', 'd'].map(rules)).toEqual([['b,c'], ['a,c'], ['a,b'], []]);
    expect(get('a').requireds[0].customText).toBe('Incompatible with: b and c');
    const before = JSON.stringify(app.rows);
    syncOnlyOnes();
    expect(JSON.stringify(app.rows)).toBe(before);

    await take('a');
    expect(['a', 'b', 'c', 'd'].map((one) => checkRequirements(get(one).requireds))).toEqual([true, false, false, true]);
    await deselectObject(get('a'), app.rows[0], { linkedObjects: [] } as any);
    expect(checkRequirements(get('c').requireds)).toBe(true);

    leaveGroup(get('b'), 'groups', 0);
    joinGroup(get('d'), 'groups', id);
    removeChoice(app.rows[0], 0);
    syncOnlyOnes();
    expect(['b', 'c', 'd'].map(rules)).toEqual([[], ['d'], ['c']]);
    setOnlyOne(id, false);
    syncOnlyOnes();
    expect(['b', 'c', 'd'].map(rules)).toEqual([[], [], []]);
});

it('remembers with points the player never sees, and a text can ask by name', async () => {
    remember(get('a'), 'met the witch');
    remember(get('a'), 'Met the witch');
    remember(get('c'), 'met the witch');
    expect([memories().length, remembered(get('a')).length, remembered(get('c')).length]).toEqual([1, 1, 1]);
    const { html, errors } = readMarks('{if met the witch: She nods | not met the witch: x}', get('b'));
    expect(errors).toEqual([]);
    expect(html).toContain('data-if="if-1"');
    const asks = get('b').textRules[0].requireds;
    expect(checkRequirements(asks)).toBe(false);
    await take('a');
    expect(checkRequirements(asks)).toBe(true);
    forgetMemory(get('a'), remembered(get('a'))[0]);
    expect(checkRequirements(asks)).toBe(false);
});
