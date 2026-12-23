// @vitest-environment happy-dom
// The automatic players on small games where the right answer is known.
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { selectObject } from '$core/store/engine/select';
import { installClock } from '$lib/analysis/clock';
import { openGame } from '$lib/analysis/player';
import { authorProject, lighten } from '$lib/analysis/project';
import { addTally, statsOf } from '$lib/analysis/tally';
import { priceTable } from '$lib/analysis/prices';
import { findings } from '$lib/analysis/findings';
import { STYLES, type Style } from '$lib/analysis/types';

const removeClock = installClock();
afterAll(removeClock);
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}); });

const needs = (reqId: string, required = true) => ({ required, requireds: [], orRequired: [], id: '', type: 'id', reqId, reqId1: '', reqId2: '', reqId3: '', reqPoints: 0, showRequired: true, operator: '', afterText: '', beforeText: '' });
const score = (value: number, id = 'gold', more = {}) => ({ id, value, idx: '', type: '', beforeText: '', afterText: '', requireds: [], showScore: true, ...more });
const card = (id: string, scores: any[] = [], more = {}) => ({ id, title: `Card ${id}`, text: '', image: '', template: 1, objectWidth: '', isActive: false, multipleUseVariable: 0, selectedThisManyTimesProp: 0, requireds: [], addons: [], scores, groups: [], ...more });
const row = (id: string, objects: any[], more = {}) => ({ id, title: `Row ${id}`, titleText: '', image: '', template: 1, objectWidth: 'col-sm-6', allowedChoices: 0, currentChoices: 0, requireds: [], objects, ...more });
const point = (id: string, start: number, more = {}) => ({ id, name: id, startingSum: start, initValue: start, activatedId: '', beforeText: '', afterText: '', belowZeroNotAllowed: true, ...more });
const game = (rows: any[], pointTypes: any[] = [point('gold', 10)], more = {}): any => ({ version: '2.11.4', rows, pointTypes, backpack: [], words: [], groups: [], variables: [], globalRequirements: [], ...more });

async function tallyOf(project: any, runs: number, styles: readonly Style[] = STYLES, seed = 1, from = 0) {
    const played = await openGame(lighten(project));
    for (let i = from; i < from + runs; i++) await played.play(i, styles[i % styles.length], seed);
    return played.tally;
}
const statsFor = async (project: any, runs = 60, styles: readonly Style[] = STYLES, seed = 1) => statsOf(await tallyOf(project, runs, styles, seed), { seed, ms: 0, isCut: false });
const cardOf = (stats: any, id: string) => stats.cards.find((x: any) => x.id === id);

describe('players', () => {
    it('see what can be paid and what cannot', async () => {
        const stats = await statsFor(game([row('a', [card('free'), card('cheap', [score(3)]), card('dragon', [score(40)])])]));
        expect(stats).toMatchObject({ runs: 60, broken: 0 });
        expect(cardOf(stats, 'free')).toMatchObject({ there: 60, open: 60, dear: 0, closed: 0 });
        expect(cardOf(stats, 'dragon')).toMatchObject({ there: 60, open: 0, dear: 60, taken: 0, short: { point: 'gold', price: 40, n: 60 } });
        const [example] = stats.examples.slice(cardOf(stats, 'dragon').example);
        expect(example.code).not.toContain('dragon');
    });
    it('say which card has closed another', async () => {
        const stats = await statsFor(game([
            row('a', [card('x'), card('y')], { allowedChoices: 1 }),
            row('b', [card('of x', [], { requireds: [needs('x')] }), card('not with y', [], { requireds: [needs('y', false)] }), card('of nobody', [], { requireds: [needs('hidden')] })]),
            row('c', [card('hidden', [], { isNotSelectable: true })]),
        ]));
        expect(cardOf(stats, 'of nobody')).toMatchObject({ closed: 60, by: [{ id: 'hidden', how: 'needs', n: 60 }] });
        const [x, y] = [cardOf(stats, 'x').taken, cardOf(stats, 'y').taken];
        expect(cardOf(stats, 'of x')).toMatchObject({ open: x, closed: 60 - x });
        expect(cardOf(stats, 'not with y')).toMatchObject({ by: [{ id: 'y', how: 'against' }] });
        expect(cardOf(stats, 'not with y').open).toBeGreaterThanOrEqual(60 - y); // y can be taken at the second look
        expect(x + y).toBeLessThanOrEqual(60);
        expect(stats.cards.find(({ id }) => id === 'hidden')).toBeUndefined();
        expect(stats.rows.find(({ id }) => id === 'a')!.full).toBe(x + y);
    });
    it('do not see a row that is not shown, and come back for what has opened later', async () => {
        const stats = await statsFor(game([
            row('early', [card('late one', [], { requireds: [needs('key')] })], { }),
            row('gate', [card('key'), card('no key')], { allowedChoices: 1 }),
            row('secret', [card('s')], { requireds: [needs('key')] }),
        ]));
        const keys = cardOf(stats, 'key').taken;
        expect(keys).toBeGreaterThan(10);
        expect(cardOf(stats, 'late one').open).toBe(keys);
        expect(cardOf(stats, 's').there).toBe(keys);
    });
    it('keep to a budget the game does not enforce, and know a counter from money', async () => {
        const stats = await statsFor(game([row('a', [card('p', [score(6)]), card('q', [score(6)]), card('strong', [score(-1, 'strength')]), card('weak', [score(1, 'strength')])])],
            [point('gold', 10, { belowZeroNotAllowed: false }), point('strength', 0, { belowZeroNotAllowed: false })]));
        const [gold, strength] = stats.points;
        expect([gold.isMoney, strength.isMoney]).toEqual([true, false]);
        expect(gold.end.left.q1).toBeGreaterThanOrEqual(4);
        expect(cardOf(stats, 'weak')).toMatchObject({ open: 60, dear: 0 });
    });
    it('are not held up by delays, questions and dialogs', async () => {
        const stats = await statsFor(game([row('a', [
            card('slow', [], { isSelectDelayed: true, selectDelayTime: 5000, isFadeTransition: true }),
            card('sure', [], { confirmIsOn: true }), card('name', [], { textfieldIsOn: true, customTextfieldIsOn: true, idOfTheTextfieldWord: 'w' }), card('pic', [], { isImageUpload: true }),
        ])], undefined, { words: [{ id: 'w', replaceText: '' }] }));
        expect(stats.broken).toBe(0);
        for (const { taken } of stats.cards) expect(taken).toBeGreaterThan(10);
    });
    it('leave nothing behind for the next play', async () => {
        const project = game([row('a', [card('stays', [score(2)], { notDeselectedByClean: true }), card('more room', [], { addToAllowChoice: true, idOfAllowChoice: ['b'], numbAddToAllowChoice: 1 }), card('auto', [], { isAutoActive: true })]), row('b', [card('1'), card('2'), card('3')], { allowedChoices: 1 })]);
        const together = await tallyOf(project, 12);
        const alone = [];
        for (let i = 0; i < 12; i++) alone.push(await tallyOf(project, 1, STYLES, 1, i));
        const plain = (tally: any) => statsOf(tally, { seed: 1, ms: 0, isCut: false });
        expect(plain(alone.reduce(addTally))).toEqual(plain(together));
    });
    it('play the same with the same seed, and an example can be played again', async () => {
        const project = game([row('a', Array.from({ length: 12 }, (_, i) => card(`c${i}`, [score(i % 4)])))]);
        const [one, two, other] = [await statsFor(project), await statsFor(project), await statsFor(project, 60, STYLES, 2)];
        expect(one).toEqual(two);
        expect(other.cards).not.toEqual(one.cards);
        const { style, seed, code } = one.examples[2];
        expect(await (await openGame(lighten(project))).playOn('', style, seed)).toBe(code);
    });
    it('go on from what is taken', async () => {
        const project = game([row('a', [card('x', [score(4)]), card('y')], { allowedChoices: 1 }), row('b', [card('z', [score(2)])])]);
        const code = await (await openGame(lighten(project))).playOn('x', 'spender', 5);
        expect(code.split(',')).toEqual(['x', 'z']);
    });
});

describe('the open game', () => {
    it('is not changed, and is given as its author has made it', async () => {
        await initializeApp(game([row('a', [card('x', [score(4)]), card('y')])]));
        const before = authorProject();
        await selectObject(app.rows[0].objects[0], app.rows[0], { linkedObjects: [] });
        const now = JSON.stringify(app);
        const project = authorProject();
        expect(project).toEqual(before);
        expect(project.pointTypes[0].startingSum).toBe(10);
        lighten(project);
        const stats = statsOf({ order: [], runs: {}, broken: 0, cards: [], rows: [], points: [], plays: new Map() }, { seed: 1, ms: 0, isCut: false });
        findings(stats, project);
        priceTable(project);
        expect(JSON.stringify(app)).toBe(now);
        expect(project).toEqual(before);
    });
});

describe('prices', () => {
    it('are added up, measured against what is left, and one that stands out is named', () => {
        const cards = [1, 2, 2, 3, 3].map((value, i) => card(`c${i}`, [score(value)]));
        const table = priceTable(game([row('gifts', [card('g', [score(-6)])]), row('shop', [...cards, card('typo', [score(30)])])]));
        const [gold] = table.points;
        expect(gold).toMatchObject({ isMoney: true, start: 10, gives: 6, givers: 1, costs: 41, takers: 6 });
        expect(gold.rows[1]).toMatchObject({ row: 'shop', count: 6, median: 3, least: 1, most: 30, budget: 13 });
        expect(table.cards.filter((one) => one.isOutlier).map(({ id, isOutlier }) => [id, isOutlier])).toEqual([['typo', 'dear']]);
        expect(table.cards.find(({ id }) => id === 'typo')!.share).toBeCloseTo(30 / 13);
    });
});

describe('findings', () => {
    const hintsFor = async (project: any, runs = 90) => findings(await statsFor(project, runs), project);
    const shop = (n: number, price: number, name = 's') => Array.from({ length: n }, (_, i) => card(`${name}${i}`, [score(price)]));

    it('have nothing to say of a sound game', async () => {
        expect(await hintsFor(game([row('a', [card('x'), card('y')], { allowedChoices: 1 }), row('b', shop(8, 3))]))).toEqual([]);
    });
    it('name the card nobody can ever pay, with a play that shows it', async () => {
        const [hint] = await hintsFor(game([row('a', [...shop(4, 3), card('dragon', [score(40)])])]));
        expect(hint).toMatchObject({ kind: 'unpaid', ids: ['dragon', 'gold'], text: 'Nobody can ever pay for “Card dragon”: it costs 40 gold, and a player who takes everything that gives gold has 10.' });
        expect(hint.example).toBeTypeOf('number');
    });
    it('see points that are never short, and none where they are', async () => {
        const kinds = async (start: number) => (await hintsFor(game([row('a', shop(6, 2))], [point('gold', start)]))).map(({ kind }) => kind);
        expect(await kinds(50)).toEqual(['never-short']);
        expect(await kinds(6)).toEqual([]);
    });
    it('see a card that clears itself away, a click that does nothing and a section that is shut', async () => {
        const hints = await hintsFor(game([
            row('a', [card('begin', [], { cleanACtivatedOnSelect: true }), card('other')]),
            row('b', ['1', '2', '3'].map((id) => card(`b${id}`, [], { requireds: [needs('begin')] }))),
        ], []));
        expect(hints.map(({ kind }) => kind)).toEqual(['dead-click', 'skipped-row']);
        expect(hints[0].ids).toEqual(['begin', 'b1', 'b2', 'b3']);
        const [dead] = await hintsFor(game([row('a', [card('no', [score(-1)], { requireds: [{ ...needs('gold'), type: 'points', operator: '3', reqPoints: 10, cmpType: 0 }] }), card('yes')])]));
        expect(dead).toMatchObject({ kind: 'dead-click', ids: ['no'] });
    });
    it('say that two things never come together', async () => {
        const both = card('both', [], { requireds: [needs('x'), needs('y')] });
        const hints = await hintsFor(game([row('a', [card('x', [], { requireds: [needs('y', false)] }), card('y', [], { requireds: [needs('x', false)] })]), row('b', [both, card('z')])], []), 120);
        expect(hints.map(({ kind, ids }) => [kind, ids[0]])).toEqual([['never-together', 'both']]);
    });
    it('keep silent about points nobody sees', async () => {
        expect(await hintsFor(game([row('a', shop(6, 2))], [point('gold', 50, { isNotShownPointBar: true })]))).toEqual([]);
    });
});

it('sections stand in the order of the page, whichever row a player saw first', async () => {
    const rows = [row('a', [card('x'), card('y')], { allowedChoices: 1 }), row('sometimes', [card('s')], { requireds: [needs('x')] }), row('z', [card('w')])];
    expect((await statsFor(game(rows))).points[0].sections.map((one) => one.row)).toEqual(['a', 'sometimes', 'z']);
});

it('asks the author about points nobody can tell of, and takes the answer', async () => {
    const { moneyOf, unsurePoints } = await import('$lib/analysis/money');
    const cards = [...Array(6)].map((_, i) => ({ id: `c${i}`, scores: [{ id: 'p', value: 2 }] }));
    const project = (more = {}) => ({ pointTypes: [{ id: 'p', startingSum: 0, ...more }], rows: [{ id: 'r', objects: cards }] });
    expect([unsurePoints(project()), [...moneyOf(project())]]).toEqual([['p'], []]);
    expect([unsurePoints(project({ editorIsBudget: true })), [...moneyOf(project({ editorIsBudget: true }))]]).toEqual([[], ['p']]);
    expect([unsurePoints(project({ editorIsBudget: false })), [...moneyOf(project({ editorIsBudget: false }))]]).toEqual([[], []]);
    expect(unsurePoints(project({ startingSum: 10 }))).toEqual([]);
});

it('turns the pages, and leaves the way around the game alone', async () => {
    const page = (n: number) => row(`p${n}`, [card(`a${n}`, [score(2)]), card(`b${n}`, [score(-1)])], { requireds: n ? [needs(`next${n}`)] : [] });
    const next = (n: number) => row(`n${n}`, [card(`next${n}`)], { requireds: [needs(`next${n}`, false), ...(n > 1 ? [needs(`next${n - 1}`)] : [])] });
    const stats = await statsFor(game([page(0), next(1), page(1), next(2), page(2), row('end', [card('sandbox', [score(-1000)])], { requireds: [needs('next2')] })]));
    expect(stats.rows.find(({ id }) => id === 'p2')!.there).toBe(60);
    expect(cardOf(stats, 'sandbox')).toBeUndefined();
    expect(stats.lost).toBeUndefined();
    const branch = Array.from({ length: 5 }, (_, i) => row(`b${i}`, [card(`x${i}`)], { requireds: [needs('left')] }));
    expect((await statsFor(game([row('fork', [card('left'), card('right'), card('middle')], { allowedChoices: 1 }), ...branch]))).lost).toMatchObject({ row: 'fork' });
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
