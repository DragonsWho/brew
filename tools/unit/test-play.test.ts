// @vitest-environment happy-dom
// Trying a game out in the editor: clear and bring back, stages, points left after each section, test builds.
import { beforeEach, expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { activatedMap, app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { selectObject, deselectObject } from '$core/store/engine/select';
import { renameRefs } from '$lib/store/editor/refs';
import { bringBack, clearPlay, dropBuild, isPlayed, keepBuild, loadPlay, forgetPlays, play, sections, stageTo, testBuilds, unknownIn, whole } from '$lib/store/editor/test-play.svelte';

const price = (value: number, requireds: any[] = []) => ({ idx: `s${Math.random()}`, id: 'g', value, type: '', requireds, beforeText: '', afterText: '', showScore: true });
const card = (id: string, value: number, more = {}) => ({ id, title: id, text: '', addons: [], scores: [price(value)], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const row = (id: string, objects: any[], more = {}) => ({ id, title: id, titleText: '', template: 2, objectWidth: 'col-md-4', requireds: [], allowedChoices: 0, currentChoices: 0, objects, ...more });
const needs = (id: string) => ({ required: true, requireds: [], orRequired: [], orRequireds: [], id: '', type: 'id', reqId: id, reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: true, operator: '', afterText: '', beforeText: '', orNum: 1 });
beforeEach(async () => {
    forgetPlays();
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'g', name: 'Gold', startingSum: 20, initValue: 20, activatedId: '', beforeText: '', afterText: '' }], rows: [
        row('race', [card('elf', 5), card('orc', -3)]),
        row('text', [card('note', 0, { isNotSelectable: true })], { isInfoRow: true }),
        row('gear', [card('bow', 4, { requireds: [needs('elf')], activateOtherChoice: true, activateThisChoice: 'arrows' }), card('axe', 6)]),
        row('end', [card('arrows', 1), card('ship', 2)]),
    ] } as any);
});
const at = (id: string) => choiceMap.get(id)!;
const take = (id: string) => selectObject(at(id).choice, at(id).row, { linkedObjects: [] } as any);
const taken = () => [...activatedMap.keys()].sort().join();
const gold = () => app.pointTypes[0].startingSum;

it('clears and brings back', async () => {
    for (const id of ['elf', 'bow', 'ship']) await take(id);
    expect([taken(), gold()]).toEqual(['arrows,bow,elf,ship', 8]);
    await clearPlay();
    expect([taken(), gold()]).toEqual(['', 20]);
    await clearPlay(); // nothing there: what can be brought back stays
    await bringBack();
    expect([taken(), gold(), play.last]).toEqual(['arrows,bow,elf,ship', 8, '']);
});

it('tells what is left after each section', async () => {
    for (const id of ['elf', 'orc', 'bow', 'ship']) await take(id);
    expect(sections().map(({ row, cards, left }) => [row.id, cards.join(), left.g])).toEqual([['race', 'elf,orc', 18], ['gear', 'bow', 14], ['end', 'arrows,ship', 11]]);
    expect(sections().at(-1)!.left.g).toBe(gold());
});

it('goes back to a section and on again, with what was changed there', async () => {
    for (const id of ['elf', 'bow', 'ship']) await take(id);
    const all = whole();
    await stageTo(app.rows[2]);
    // The arrows came with the bow, though they stand further down.
    expect([taken(), gold(), play.stage]).toEqual(['arrows,bow,elf', 10, 'gear']);
    expect(whole().split(',').sort()).toEqual(all.split(',').sort());
    await stageTo(app.rows[0]);
    expect([taken(), gold()]).toEqual(['elf', 15]);
    await deselectObject(at('elf').choice, at('elf').row, { linkedObjects: [] } as any);
    await take('orc');
    await stageTo();
    expect([taken().includes('orc'), taken().includes('ship'), taken().includes('elf'), taken().includes('bow'), play.stage]).toEqual([true, true, false, false, undefined]);
    await stageTo(app.rows[3]); // the last one: nothing is behind it
    expect(play.stage).toBeUndefined();
});

it('keeps test builds in the project, they follow renamed cards', async () => {
    expect(keepBuild()).toBeUndefined();
    for (const id of ['elf', 'bow']) await take(id);
    const build = keepBuild()!;
    expect(build.name).toBe('elf, bow');
    expect(isPlayed(build)).toBe(true);
    await clearPlay();
    await take('axe');
    expect(isPlayed(testBuilds()[0])).toBe(false);
    await loadPlay(testBuilds()[0].code);
    expect([taken(), play.last]).toEqual(['arrows,bow,elf', 'axe']);
    expect(unknownIn('elf,dragon/ON#2')).toBe(1);

    const copy = { rows: [], editorBuilds: [{ code: 'elf,dice/RND#bow/RON#2/AND#elf,race/RP#g/NUM#3' }] };
    renameRefs(copy, { choice: new Map([['elf', 'high-elf'], ['bow', 'long-bow']]), row: new Map([['race', 'people']]) });
    expect(copy.editorBuilds[0].code).toBe('high-elf,dice/RND#long-bow/RON#2/AND#high-elf,people/RP#g/NUM#3');
    dropBuild(testBuilds()[0].id);
    expect('editorBuilds' in app).toBe(false);
});
