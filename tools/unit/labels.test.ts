// @vitest-environment happy-dom
// The build as text and the texts of requirements.
import { beforeEach, expect, it } from 'vitest';
import { activatedMap, app, choiceMap, groupMap, pointTypeMap, rowMap } from '$core/store/state/app.svelte';
import { getChoiceTitle, getSelectedObjectId } from '$core/store/text/labels';

const text = (req: any) => getChoiceTitle({ beforeText: 'Needs', afterText: '!', reqPoints: 3, ...req });

beforeEach(() => {
    for (const map of [activatedMap, choiceMap, groupMap, pointTypeMap, rowMap]) map.clear();
    choiceMap.set('a', { choice: { id: 'a', title: 'Sword', scores: [{ isRandom: true, setValue: true, value: 4 }, { value: 1 }], isActivateRandom: true, activatedRandom: ['b/ON#2'], activatedRandomMul: [['b', 'c/ON#1']], isImageUpload: true, image: 'x,y' } } as any);
    pointTypeMap.set('p', { name: 'Gold' } as any);
    groupMap.set('g', { name: 'Arms' } as any);
    Object.assign(app, { defaultOrReq: 'of', orderOrReqText: '2', orderSelReqText: '2' });
});

it('writes a single choice with its picture, a multiple one with its count', () => {
    activatedMap.set('a', { multiple: 0 });
    activatedMap.set('gone', { multiple: 0 });
    expect(getSelectedObjectId()).toBe('a/RS#0:4/RND#b/RON#2/IMG#x/CHAR#y');
    activatedMap.set('a', { multiple: 2 });
    expect(getSelectedObjectId()).toBe('a/ON#2/RS#0:4/RND#b/AND#c/RON#1');
});

it('names what a requirement asks for', () => {
    expect(text({ type: 'id', reqId: 'a' })).toBe('Needs Sword !');
    expect(text({ type: 'id', reqId: 'a/ON#2' })).toBe('Needs 2 Sword !');
    expect(text({ type: 'id', reqId: 'gone' })).toBe('Needs  !');
    expect(text({ type: 'points', reqId: 'p' })).toBe('Needs 3 Gold !');
    expect(text({ type: 'selFromGroups', selGroups: ['g', 'gone'] })).toBe('Needs 3 of Arms !');
    const or = { type: 'or', orRequireds: [{ type: 'id', reqId: 'a' }, { type: 'points', reqId: 'p', reqPoints: 5 }] };
    expect(text(or)).toBe('Needs 1 of Sword, 5 Gold !');
    app.orderOrReqText = '1';
    expect(text({ ...or, orNum: 2 })).toBe('Needs Sword, 5 Gold of 2 !');
});
