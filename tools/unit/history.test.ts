// @vitest-environment happy-dom
// Ctrl+Z for everything (docs/history.md): whatever is changed through the editor's functions comes back, in both directions, and
// what is only played is not an edit.
import { afterEach, beforeEach, expect, it } from 'vitest';
import { app, activatedMap, choiceMap, defaultApp, groupMap, pointTypeMap, rowMap, scoreSet, variableMap, wordMap } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { initializeApp } from '$core/store/format/load';
import { deselectObject, selectObject } from '$core/store/engine/select';
import type { Choice, Row } from '$core/store/types';
import { installEditorHooks } from '$lib/store/editor/install';
import { closeStep, history, joinSteps, mark, redo, undo, undoTo, watchHistory } from '$lib/store/editor/history.svelte';
import { addChoice, cloneChoice, cloneRow, createNewRow, moveChoice, moveRow, moveRowUp } from '$lib/store/editor/rows';
import { addPoint, addPrice, commitChoiceId, commitRowId, dropPrice, insertAddons, joinGroup, leaveGroup, putPrice, removeAddon, removeChoice, removePoint, removeRow, repriceScore, setStart } from '$lib/store/editor/objects';
import { dropOwn, paintOver, wearSkin } from '$lib/store/editor/paint.svelte';
import { tell } from '$lib/store/editor/what-changed';

installEditorHooks();
const choice = (id: string, more = {}) => ({ id, title: id, text: '', image: '', template: 1, isActive: false, multipleUseVariable: 0, addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
const row = (id: string, objects: object[], more = {}) => ({ id, title: id, titleText: '', allowedChoices: 0, currentChoices: 0, requireds: [], objects, ...more });
const score = (idx: string, id: string, value: number) => ({ idx, id, value, type: '', requireds: [], beforeText: 'Cost:', afterText: 'x', showScore: true });

let stop: () => void;
beforeEach(async () => {
    await initializeApp({
        ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
        pointTypes: [{ id: 'p', name: 'Coins', startingSum: 20, initValue: 20, activatedId: '', beforeText: 'Coins:', afterText: '' }],
        groups: [{ id: 'g', name: 'G', elements: ['c1'], rowElements: [] }], words: [{ id: 'w', replaceText: 'nobody' }], variables: [{ id: 'v', isTrue: false }],
        rows: [
            row('r1', [choice('c1', { groups: ['g'], scores: [score('s1', 'p', 5)], textfieldIsOn: true, idOfTheTextfieldWord: 'w', wordChangeSelect: 'somebody', wordChangeDeselect: 'left' }), choice('c2', { scores: [score('s2', 'p', 3)] }),
                choice('c3', { changeTemplates: true, changeTemplatesList: 'c2', changeToThisTemplate: 3, addToAllowChoice: true, idOfAllowChoice: ['r2'], numbAddToAllowChoice: 1 })]),
            row('r2', [choice('d1'), choice('d2')], { allowedChoices: 1 }), row('r3', [choice('e1')]),
        ],
    } as any);
    stop = watchHistory();
    closeStep(true);
});
afterEach(() => stop());

/** Without what play and the editor keep on the same objects. */
const plain = () => JSON.parse(JSON.stringify(app, (key, value) => ['activated', 'tmpRow', 'tmpChoice'].includes(key) ? undefined : value));
const card = (id: string) => choiceMap.get(id)!.choice as Choice;
function consistent() {
    const choices: string[] = [], scores: string[] = [];
    [app.rows, app.backpack].forEach((list) => list.forEach((r, i) => {
        expect(r.index, r.id).toBe(i);
        expect(rowMap.get(r.id) === r, r.id).toBe(true);
        r.objects.forEach((c, j) => {
            expect(c.index, c.id).toBe(j);
            for (const x of [c, ...c.addons.filter((y) => y.isSelectable)] as Choice[]) {
                choices.push(x.id);
                scores.push(...x.scores.map((s) => s.idx));
                expect(choiceMap.get(x.id)?.choice === x && choiceMap.get(x.id)?.row === r, x.id).toBe(true);
                for (const g of x.groups ?? []) expect(groupMap.get(g)?.elements, x.id).toContain(x.id);
            }
            for (const x of c.addons) expect(x.parentId).toBe(c.id);
        });
    }));
    expect([...choiceMap.keys()].sort()).toEqual(choices.sort());
    expect([...scoreSet].sort()).toEqual(scores.sort());
    expect([...rowMap.keys()].sort()).toEqual([...app.rows, ...app.backpack].map((x) => x.id).sort());
    for (const [map, list] of [[pointTypeMap, app.pointTypes], [groupMap, app.groups], [wordMap, app.words], [variableMap, app.variables]] as const) {
        expect([...map.keys()].sort()).toEqual(list.map((x) => x.id).sort());
        for (const x of list) expect(map.get(x.id) === x, x.id).toBe(true);
    }
    for (const g of app.groups) for (const id of g.elements) expect(choiceMap.has(id), `group keeps ${id}`).toBe(true);
}

it('brings back every kind of edit, and does it again', async () => {
    const edits: [string, () => void][] = [
        ['text of “c1!”', () => { card('c1').title += '!'; }],
        ['picture of “c2”', () => { card('c2').image = 'data:image/png;base64,AAAA'; }],
        ['price of “c2”', () => { card('c2').scores[0].value = 4; }],
        ['requirement of “d1”', () => { card('d1').requireds.push({ type: 'id', reqId: 'c1', required: true, requireds: [] } as never); }],
        ['settings of row “r2”', () => { rowMap.get('r2')!.allowedChoices = 2; }],
        ['“c2” deleted', () => removeChoice(app.rows[0], 1)],
        ['“d2” moved', () => { moveChoice(app.rows[1], 1, app.rows[0], 0); }],
        ['“c3” moved', () => { moveChoice(app.rows[0], 2, app.rows[0], 0); }],
        ['“New” added', () => { addChoice(app.rows[2]); app.rows[2].objects.at(-1)!.title = 'New'; }],
        ['row “r3” moved', () => moveRowUp(2)],
        ['row “r1” deleted', () => removeRow(app.rows, 0)],
        ['points', () => setStart(app.pointTypes[0], 33)],
        ['words', () => { app.words[0].replaceText = 'all'; }],
        ['look of the game', () => { app.styling.objectBgColor = '#123456'; }],
        ['settings', () => { app.useVW = true; }],
        ['look of “d1”', () => paintOver('one', { row: choiceMap.get('d1')!.row, choice: card('d1') }, { objectBgColor: '#111111' })],
        ['shared requirements', () => { app.globalRequirements = [{ id: 'q', name: 'Q', requireds: [] }] as never; }],
    ];
    const states = [plain()];
    for (const [, edit] of edits) { edit(); closeStep(true); states.push(plain()); }
    for (let i = edits.length; i-- > 0;) { await undo(); expect(plain(), edits[i][0]).toEqual(states[i]); consistent(); }
    expect(history.canUndo).toBe(false);
    await undo();
    for (let i = 0; i < edits.length; i++) { await redo(); expect(plain(), edits[i][0]).toEqual(states[i + 1]); consistent(); }
    expect(history.canRedo).toBe(false);
});

it('says what a step was', () => {
    const step = (edit: () => void) => { const was = mark().tree; edit(); closeStep(true); return tell(was, mark().tree); };
    expect(step(() => { card('c1').title = 'Mage'; })).toBe('text of “Mage”');
    expect(step(() => { for (const id of ['c1', 'c2']) card(id).scores[0].value++; })).toBe('price of 2 cards');
    expect(step(() => moveChoice(app.rows[0], 0, app.rows[0], 3))).toBe('“Mage” moved');
    expect(step(() => moveChoice(app.rows[0], 2, app.rows[2], 0))).toBe('“Mage” moved');
    expect(step(() => removeRow(app.rows, 2))).toBe('row “r3” deleted');
    expect(step(() => { card('c2').id = 'cc'; commitChoiceId(card('c2'), app.rows[0], 'c2'); })).toBe('id of “c2”');
    expect(step(() => { app.styling.objectMargin = 3; app.pointTypes[0].name = 'Gold'; })).toMatch(/look of the game|points/);
});

it('what is played is not an edit, and stays taken', async () => {
    for (const id of ['c1', 'c3', 'd1', 'd2']) await selectObject(card(id), choiceMap.get(id)!.row, { linkedObjects: [] } as never);
    closeStep(true);
    expect([app.pointTypes[0].startingSum, app.words[0].replaceText, card('c2').template, app.rows[1].allowedChoices, [...activatedMap.keys()]]).toEqual([15, 'somebody', 3, 2, ['c1', 'c3', 'd1', 'd2']]);
    expect(history.canUndo).toBe(false);

    repriceScore(card('c1'), card('c1').scores[0], 9);
    closeStep(true);
    card('c2').template = 2;
    expect(app.pointTypes[0].startingSum).toBe(11);
    await undo();
    if (history.canUndo) await undo();
    expect([app.pointTypes[0].startingSum, app.words[0].replaceText, card('c2').template, app.rows[1].allowedChoices, [...activatedMap.keys()]]).toEqual([15, 'somebody', 3, 2, ['c1', 'c3', 'd1', 'd2']]);
    await redo();
    expect(app.pointTypes[0].startingSum).toBe(11);
    await undo();

    removeChoice(app.rows[0], 0);
    closeStep(true);
    await undo();
    expect([!!card('c1').isActive, app.pointTypes[0].startingSum, [...activatedMap.keys()]]).toEqual([true, 15, ['c1', 'c3', 'd1', 'd2']]);
    await deselectObject(card('c1'), app.rows[0], { linkedObjects: [] } as never);
    for (const id of ['c3', 'd1', 'd2']) await deselectObject(card(id), choiceMap.get(id)!.row, { linkedObjects: [] } as never);
    closeStep(true);
    await cleanActivated();
    closeStep(true);
    expect(history.canRedo).toBe(true); // playing on does not end it
    consistent();
});

it('an edit that has nothing to do with what is taken leaves the game being played alone', async () => {
    // What a build code does not hold: here points and a flag that depend on the order of clicks.
    await selectObject(card('c1'), app.rows[0], { linkedObjects: [] } as never);
    app.pointTypes[0].startingSum = 7;
    card('c1').scores[0].discountScore = 3;
    closeStep(true);
    addChoice(app.rows[2]);
    closeStep(true);
    await selectObject(card('d1'), app.rows[1], { linkedObjects: [] } as never);
    closeStep(true);
    const state = () => [app.pointTypes[0].startingSum, card('c1').scores[0].discountScore, [...activatedMap.keys()], app.words[0].replaceText];
    const was = state();
    for (const go of [undo, redo, undo]) { await go(); expect(state()).toEqual(was); }
    consistent();
});

it('an edit of a taken card, undone after more clicks: as if they had been made without it', async () => {
    const click = (id: string) => selectObject(card(id), choiceMap.get(id)!.row, { linkedObjects: [] } as never);
    await click('c1');
    app.pointTypes[0].startingSum -= 1; // left by the order of clicks
    closeStep(true);
    repriceScore(card('c1'), card('c1').scores[0], 9);
    closeStep(true);
    expect(app.pointTypes[0].startingSum).toBe(10);
    await click('c2');
    closeStep(true);
    await undo();
    expect([app.pointTypes[0].startingSum, [...activatedMap.keys()]]).toEqual([11, ['c1', 'c2']]);
    await redo();
    expect([app.pointTypes[0].startingSum, [...activatedMap.keys()]]).toEqual([7, ['c1', 'c2']]);
});

it('how often a card must be taken at least comes back too', async () => {
    Object.assign(card('d1'), { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0, numMultipleTimesPluss: 5 });
    closeStep(true);
    card('d1').numMultipleTimesMinus = card('d1').initMultipleTimesMinus = 2;
    closeStep(true);
    await undo();
    expect([card('d1').numMultipleTimesMinus, card('d1').initMultipleTimesMinus]).toEqual([0, 0]);
});

it('the player\'s view and back: the steps are still there', async () => {
    const was = plain();
    card('c1').title = 'Mage';
    closeStep(true);
    stop();
    stop = watchHistory();
    expect(history.canUndo).toBe(true);
    await undo();
    expect(plain()).toEqual(was);
});

it('a font that arrives later belongs to the step that chose it', async () => {
    const was = plain();
    app.styling.objectTitle = 'Lora';
    app.googleFonts.push('Lora');
    closeStep(true);
    app.customFonts.push('data:text/css;base64,AAAA');
    app.googleFonts = [];
    closeStep(true);
    await undo();
    expect([plain(), history.canUndo]).toEqual([was, false]);
    await redo();
    expect([app.styling.objectTitle, app.customFonts.length]).toEqual(['Lora', 1]);
});

it('many parts, one step, and the way back out of them', async () => {
    const start = plain(), from = mark();
    card('c1').image = 'data:,1'; closeStep(true);
    card('c1').image = 'data:,2'; closeStep(true);
    card('c1').image = 'data:,3';
    joinSteps(from);
    await undo();
    expect(plain()).toEqual(start);
    expect(history.canUndo).toBe(false);
    await redo();
    const second = mark();
    card('c1').image = 'data:,4'; closeStep(true);
    await undoTo(second);
    expect([card('c1').image, history.canRedo]).toEqual(['data:,3', false]);
});

// A small random generator with a seed: a failure can be run again.
function random(seed: number) {
    return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
it.each([1, 2, 3, 4, 5, 6, 7, 8])('many random edits, seed %i', async (seed) => {
    const next = random(seed), of = <T>(list: T[]) => list[Math.floor(next() * list.length)], n = (max: number) => Math.floor(next() * max);
    const aRow = () => of(app.rows), withCards = () => of(app.rows.filter((r) => r.objects.length)), aCard = () => of(withCards()?.objects ?? []);
    const edits: (() => unknown)[] = [
        () => createNewRow(n(app.rows.length + 1) || -1), () => { const r = aRow(); addChoice(r, n(r.objects.length + 1)); }, () => { const r = aRow(); cloneRow(r, app.rows.indexOf(r)); },
        () => { const r = withCards(); cloneChoice(r, of(r.objects), n(r.objects.length)); },
        () => { if (choiceMap.size > 6) { const r = withCards(); removeChoice(r, n(r.objects.length)); } }, () => { if (app.rows.length > 3) removeRow(app.rows, n(app.rows.length)); },
        () => { const r = withCards(), to = aRow(); moveChoice(r, n(r.objects.length), to, n(to.objects.length + 1)); }, () => moveRow(n(app.rows.length), n(app.rows.length + 1)),
        () => { aCard().title = `T${n(1000)}`; }, () => { aCard().text += ' x'; }, () => { aRow().title = `R${n(1000)}`; }, () => { aCard().image = `data:,${n(1000)}`; },
        () => { const c = aCard(); addPrice(c, of(app.pointTypes)?.id, n(9)); }, () => { const c = aCard(); if (c.scores.length) dropPrice(c, of(c.scores)); }, () => { const c = aCard(); if (c.scores.length) repriceScore(c, of(c.scores), n(20)); },
        () => putPrice(aCard(), undefined, n(5)), () => setStart(of(app.pointTypes) ?? addPoint(), n(50)), () => { if (app.pointTypes.length < 4) addPoint(); else removePoint(of(app.pointTypes)); },
        () => { const c = aCard(); if (!c.groups?.includes('g')) joinGroup(c, 'groups', 'g'); else leaveGroup(c, 'groups', c.groups.indexOf('g')); },
        () => { const r = withCards(); insertAddons(r, of(r.objects), [{ id: '', title: 'part', text: '', image: '', template: 1, requireds: [], scores: [score('', 'p', 1)], groups: [], isSelectable: next() < .7 }] as never); },
        () => { const c = aCard(); if (c.addons.length) removeAddon(c, n(c.addons.length)); },
        () => { const c = aCard(), from = c.id; c.id = `id${n(1000)}`; commitChoiceId(c, choiceMap.get(from)!.row, from); }, () => { const r = aRow(), from = r.id; r.id = `row${n(1000)}`; commitRowId(r, from); },
        () => { const r = withCards(); paintOver(of(['all', 'row', 'one']), { row: r, choice: of(r.objects) }, { objectBgColor: `#${n(9)}${n(9)}${n(9)}`, objectMargin: n(20) }); }, () => dropOwn([aRow(), aCard()]),
        () => wearSkin(next() < .5 ? undefined : { name: `S${n(9)}`, pieces: [] } as never), () => { app.variables.push({ id: `v${n(1e6)}`, isTrue: next() < .5 } as never); variableMap.set(app.variables.at(-1)!.id, app.variables.at(-1)!); },
    ];
    const play = async () => { const c = aCard(), r = choiceMap.get(c.id)!.row; await (c.isActive ? deselectObject : selectObject)(c, r, { linkedObjects: [] } as never); };
    const isPlayed = seed % 2 === 0;
    // In a game that is being played only what the author has made is compared.
    const REST = ['isActive', 'multipleUseVariable', 'currentChoices', 'isEditModeOn'];
    const now = () => isPlayed ? JSON.parse(JSON.stringify(mark().tree, (key, value) => REST.includes(key) ? undefined : value)) : plain();
    const states = [now()];
    for (let i = 0; i < 150; i++) {
        const before = mark();
        if (isPlayed && next() < .4) {
            await play();
            closeStep(true);
            expect(mark(), 'play is no step').toBe(before);
        }
        of(edits)();
        closeStep(true);
        if (mark() !== before) states.push(now());
        consistent();
    }
    expect(states.length).toBeGreaterThan(100);
    // Back and forth, in uneven parts.
    let at = states.length - 1;
    for (const goal of [at - 40, at - 10, 0, 60, states.length - 1, 0, states.length - 1]) {
        while (at !== goal) { const step = Math.sign(goal - at); await (step < 0 ? undo : redo)(); at += step; }
        expect(now(), `state ${goal}`).toEqual(states[goal]);
        consistent();
        if (isPlayed) for (const point of app.pointTypes) if (!activatedMap.size) expect(point.startingSum).toBe(point.initValue);
    }
    expect([history.canUndo, history.canRedo]).toEqual([true, false]);
}, 60000);
