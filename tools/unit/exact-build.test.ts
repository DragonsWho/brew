// @vitest-environment happy-dom
// A build brings the game back as it was, though a code does not know the order of the clicks (engine/exact-build.ts).
import { beforeEach, describe, expect, it } from 'vitest';
import { activatedMap, app, choiceMap, defaultApp, mdObjects, rowMap } from '$core/store/state/app.svelte';
import { appHooks } from '$core/store/state/app-hooks';
import { exactCode, loadBuild, plainCode } from '$core/store/engine/exact-build';
import { loadActivated } from '$core/store/engine/load-build';
import { selectObject, selectedOneMore } from '$core/store/engine/select';
import { initializeApp } from '$core/store/format/load';
import { getSelectedObjectId } from '$core/store/text/labels';
import type { Choice } from '$core/store/types';

appHooks.profile = 'viewer';
const PICTURE = `data:image/png;base64,${'A'.repeat(500)}`, OWN = `data:image/png;base64,${'B'.repeat(400)}`;
const choice = (id: string, more = {}) => ({ id, title: id, text: '', image: '', template: 1, isActive: false, multipleUseVariable: 0, addons: [], scores: [], groups: [], objectDesignGroups: [], requireds: [], ...more });
const row = (id: string, objects: object[], more = {}) => ({ id, title: id, titleText: '', allowedChoices: 0, currentChoices: 0, requireds: [], objects, ...more });
const score = (idx: string, id: string, value: unknown, more = {}) => ({ idx, id, value, type: '', requireds: [], beforeText: '', afterText: '', showScore: true, ...more });
const point = (id: string, startingSum: number) => ({ id, name: id, startingSum, initValue: startingSum, activatedId: '', beforeText: '', afterText: '', allowFloat: true });
const button = (id: string, scores: object[]) => choice(id, { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesMinus: 0, numMultipleTimesPluss: 1000, multipleScoreId: '', scores });
const game = (more = {}) => ({
    ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [point('at', 1), point('gold', 10)],
    rows: [
        // Two buttons whose order decides: 1 → +1 → ×2 = 4, or ×2 → +1 = 3.
        row('turns', [button('one', [score('s1', 'at', -1, { isNotRecalculatable: true })]), button('twice', [score('s2', 'at', 0, { useExpression: true, expValue: '0 - {at}', isNotRecalculatable: true, isNotRecalculateSelf: true })])]),
        row('shop', [choice('sword', { image: PICTURE, scores: [score('s3', 'gold', 4)] }), choice('half', { multiplyPointtypeIsOn: true, multiplyWithThis: 3, pointTypeToMultiply: ['gold'], pointTypeToMultiplyList: 'gold' }),
            choice('mine', { image: PICTURE, isImageUpload: true, scores: [score('s4', 'gold', 1)] }), choice('copy', { duplicateRow: true, duplicateRowId: 'shop', duplicateRowPlace: 'shop' })]),
    ], ...more,
}) as any;
const start = (more = {}) => initializeApp(JSON.parse(JSON.stringify(game(more))));
const card = (id: string) => choiceMap.get(id)!;
const more = (id: string) => selectedOneMore(card(id).choice as Choice, card(id).row, { linkedObjects: [] } as any);
const take = (id: string) => selectObject(card(id).choice as Choice, card(id).row, { linkedObjects: [] } as any);
const sums = () => Object.fromEntries(app.pointTypes.map(({ id, startingSum }) => [id, startingSum]));
const state = () => JSON.parse(JSON.stringify({ sums: sums(), rows: app.rows, taken: [...activatedMap], order: mdObjects.map(({ id }) => id) }, (key, value) => key === 'isEditModeOn' ? undefined : value));
beforeEach(() => start());

describe('a build', () => {
    it('keeps the order of the turns', async () => {
        for (const id of ['one', 'twice', 'one', 'twice', 'twice', 'one']) await more(id);
        const was = state(), code = await exactCode();
        expect(plainCode(code)).toBe(getSelectedObjectId());
        await start();
        await loadBuild(plainCode(code));
        expect(sums()).not.toEqual(was.sums);
        await start();
        await loadBuild(code);
        expect(state()).toEqual(was);
        await more('one');
        expect(sums().at).toBe(was.sums.at + 1);
    });
    it('is put in the place of another one, and undone', async () => {
        await take('sword');
        const first = await exactCode(), was = state();
        await more('one');
        await more('twice');
        const second = await exactCode(), then = state();
        await loadBuild(first);
        expect(state()).toEqual(was);
        await loadBuild(second);
        expect(state()).toEqual(then);
        await loadBuild('');
        expect([activatedMap.size, sums()]).toEqual([0, { at: 1, gold: 10 }]);
    });
    it('finds pictures in the game instead of carrying them', async () => {
        const { choice: mine } = card('mine');
        await take('mine');
        mine.image = OWN;
        await take('sword');
        const code = await exactCode();
        expect(code.length).toBeLessThan(1600);
        await start();
        await loadBuild(code);
        expect([card('mine').choice.image, card('sword').choice.image]).toEqual([OWN, PICTURE]);
        expect(sums().gold).toBe(5);
    });
    it('has the rows play has copied', async () => {
        await take('copy');
        await take('sword/D#1');
        const code = await exactCode(), ids = app.rows.map(({ id }) => id), was = sums();
        await start();
        await loadBuild(code);
        expect([app.rows.map(({ id }) => id), sums()]).toEqual([ids, was]);
        expect(rowMap.get('shop/D#1')).toBe(app.rows[2]);
        expect(card('sword/D#1').choice).toBe(app.rows[2].objects[0]);
        expect(card('sword/D#1').choice.isActive).toBe(true);
    });
    it('is taken anew if the rules have changed, not if only words have', async () => {
        await more('one');
        await more('twice');
        await take('sword');
        const code = await exactCode(), was = sums();
        const changed = game().rows;
        changed[1].objects[0].title = 'Better sword';
        await start({ rows: changed });
        await loadBuild(code);
        expect(sums()).toEqual(was);
        changed[1].objects[0].scores[0].value = 7;
        await start({ rows: changed });
        await loadBuild(code);
        expect(sums().gold).toBe(3);
    });
    it('stays a plain code where the exact one has no room, and a broken state does no harm', async () => {
        await take('sword');
        expect(await exactCode(40)).toBe('sword');
        const code = await exactCode();
        await start();
        await loadBuild(`${code.slice(0, -20)}`);
        expect(sums().gold).toBe(6);
    });
    it('is read by the loader of ICC Plus as well', async () => {
        await take('sword');
        const code = await exactCode();
        await start();
        await loadActivated(code);
        expect([sums().gold, [...activatedMap.keys()]]).toEqual([6, ['sword']]);
    });
});
