// @vitest-environment happy-dom
// Builds taken card by card on the real engine.
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { app } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { selectObject } from '$core/store/engine/select';
import { installClock } from '$lib/analysis/clock';
import { openGame } from '$lib/analysis/player';
import { authorProject, lighten } from '$lib/analysis/project';

const removeClock = installClock();
afterAll(removeClock);
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}); });

const needs = (reqId: string, required = true) => ({ required, requireds: [], orRequired: [], id: '', type: 'id', reqId, reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: true, operator: '', afterText: '', beforeText: '' });
const score = (value: number, id = 'gold', more = {}) => ({ id, value, idx: '', type: '', beforeText: '', afterText: '', requireds: [], showScore: true, ...more });
const card = (id: string, scores: any[] = [], more = {}) => ({ id, title: `Card ${id}`, text: '', image: '', template: 1, objectWidth: '', isActive: false, multipleUseVariable: 0, selectedThisManyTimesProp: 0, requireds: [], addons: [], scores, groups: [], ...more });
const row = (id: string, objects: any[], more = {}) => ({ id, title: `Row ${id}`, titleText: '', image: '', template: 1, objectWidth: 'col-sm-6', allowedChoices: 0, currentChoices: 0, requireds: [], objects, ...more });
const point = (id: string, start: number, more = {}) => ({ id, name: id, startingSum: start, initValue: start, activatedId: '', beforeText: '', afterText: '', belowZeroNotAllowed: true, ...more });
const game = (rows: any[], pointTypes: any[] = [point('gold', 10)], more = {}): any => ({ version: '2.11.4', rows, pointTypes, backpack: [], words: [], groups: [], variables: [], globalRequirements: [], ...more });

it('gives the open game as its author has made it', async () => {
    await initializeApp(game([row('a', [card('x', [score(4)]), card('y')])]));
    const before = authorProject();
    await selectObject(app.rows[0].objects[0], app.rows[0], { linkedObjects: [] });
    const now = JSON.stringify(app), project = authorProject();
    expect(project).toEqual(before);
    expect(project.pointTypes[0].startingSum).toBe(10);
    lighten(project);
    expect(JSON.stringify(app)).toBe(now);
});

it('takes a build that somebody has thought up, and tells what cannot be had', async () => {
    const project = game([
        row('race', [card('elf'), card('orc')], { allowedChoices: 1 }), row('n', [card('next')]),
        row('shop', [card('bow', [score(8)]), card('axe', [score(3)], { requireds: [needs('orc')] }), card('ring', [score(9)]), card('potion', [score(1)], { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: 5, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0 })], { requireds: [needs('next')] }),
        row('flaws', [card('blind', [score(-4)])], { requireds: [needs('next')] }),
    ]);
    const played = await openGame(lighten(project)), pick = (text: string) => text.split(' ').map((one) => ({ id: one.split('*')[0], uses: Number(one.split('*')[1] ?? 1) }));
    // The order does not matter: the flaw pays for the ring.
    const rich = await played.follow(pick('ring potion*3 elf blind'));
    expect(rich).toMatchObject({ refused: [], left: { gold: 2 } });
    expect(rich.taken.toSorted()).toEqual(['blind', 'elf', 'next', 'potion', 'ring']);
    const poor = await played.follow(pick('elf orc bow ring axe dragon'));
    expect(poor.refused).toEqual([{ id: 'orc', how: 'full' }, { id: 'ring', how: 'dear', point: 'gold', price: 9, left: 2 }, { id: 'axe', how: 'needs', by: ['+orc'] }, { id: 'dragon', how: 'gone' }]);
    // Pages that close behind the player: all of a page is taken before the next one is opened.
    const paged = await openGame(lighten(game([row('one', [card('a'), card('dear', [score(99)])], { requireds: [needs('next', false)] }), row('n', [card('next')]), row('two', [card('b')], { requireds: [needs('next')] })])));
    expect(await paged.follow(pick('b dear a'))).toMatchObject({ refused: [{ id: 'dear', how: 'dear' }], taken: ['a', 'next', 'b'] });
});

it('loads the build of a player as the game does, and says what its rules would refuse now', async () => {
    const played = await openGame(lighten(game([row('a', [card('x', [score(8)]), card('y', [score(8)]), card('z', [], { requireds: [needs('w')] }), card('w')])], [point('gold', 10, { belowZeroNotAllowed: false })])));
    expect(await played.reload('x,y')).toMatchObject({ refused: [], left: { gold: -6 }, taken: ['x', 'y'] });
    expect((await played.reload('z,gone')).refused).toEqual([{ id: 'z', how: 'needs', by: ['+w'] }, { id: 'gone', how: 'gone' }]);
    const strict = await openGame(lighten(game([row('a', [card('x', [score(8)]), card('y', [score(8)])])])));
    expect((await strict.reload('x,y')).refused).toHaveLength(1);
});
