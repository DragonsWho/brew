// @vitest-environment happy-dom
// Paint mode: a change reaches what its scope says, and undo brings back exactly what was there.
import { beforeEach, expect, it } from 'vitest';
import { app, makeDefaultApp } from '$core/store/state/app.svelte';
import { getStyling } from '$core/store/styling/styling';
import { canUndo, dropOwn, exceptions, forgetSteps, paintOver, scopeOf, undo } from '$lib/store/editor/paint.svelte';
import { LOOKS, styleOf } from '$lib/creator/lab/looks';
import type { Choice, Row } from '$core/store/types';

const card = (id: string) => ({ id, title: id, text: '', requireds: [], scores: [], addons: [], groups: [], isActive: false }) as unknown as Choice;
const fill = (row: Row, choice?: Choice) => getStyling('privateBackgroundIsOn', row, choice).objectBgColor;
let a: Row, b: Row;
beforeEach(() => {
    forgetSteps();
    Object.assign(app, makeDefaultApp());
    app.rows = [{ id: 'a', objects: [card('a1'), card('a2')] }, { id: 'b', objects: [card('b1')] }] as unknown as Row[];
    [a, b] = app.rows;
});

it('reaches the card, the row or the game', () => {
    paintOver('row', { row: a }, { objectBgColor: '#111111' });
    paintOver('one', { row: a, choice: a.objects[1] }, { objectBgColor: '#222222' });
    paintOver('all', {}, { objectBgColor: '#333333' });
    expect([fill(a, a.objects[0]), fill(a, a.objects[1]), fill(b, b.objects[0])]).toEqual(['#111111', '#222222', '#333333']);
    expect(['all', 'row', 'one'].map((_, i) => scopeOf('objectBgColor', [{ row: b, choice: b.objects[0] }, { row: a, choice: a.objects[0] }, { row: a, choice: a.objects[1] }][i]))).toEqual(['all', 'row', 'one']);
    expect(exceptions(['objectBgColor'], 'all', {})).toEqual([a, a.objects[1]]);
    expect(exceptions(['objectTitleColor'], 'all', {})).toEqual([]); // another part of the design
    dropOwn(exceptions(['objectBgColor'], 'all', {}), ['objectBgColor']);
    expect([fill(a, a.objects[0]), fill(a, a.objects[1]), a.isPrivateStyling]).toEqual(['#333333', '#333333', false]);
});

it('a copy starts from what is seen, without the picture of the page', () => {
    Object.assign(app.styling, { backgroundImage: 'page.png', bgColorIsOn: true });
    paintOver('row', { row: a }, { objectBorderColor: '#111111', objectBgColor: '#111111' });
    paintOver('one', { row: a, choice: a.objects[0] }, { objectBorderWidth: 7 });
    expect(a.objects[0].styling).toMatchObject({ objectBorderColor: '#111111', objectBorderWidth: 7 });
    expect(a.styling).toMatchObject({ backgroundImage: '', bgColorIsOn: false });
});

it('undo brings back everything', () => {
    const states = [], now = () => JSON.stringify([app.styling, app.rows]);
    const steps = [() => paintOver('all', {}, styleOf(LOOKS[6])), () => paintOver('row', { row: a }, { rowTitleColor: '#123456' }), () => paintOver('one', { row: a, choice: a.objects[0] }, { objectTitleColor: '#123456' }),
        () => paintOver('one', { row: a, choice: a.objects[0] }, { selFilterBgColor: '#123456' }), () => dropOwn([a, a.objects[0]])];
    for (const step of steps) {
        states.push(now());
        step();
        expect(now()).not.toBe(states.at(-1));
    }
    while (canUndo()) {
        undo();
        expect(JSON.parse(now())).toEqual(JSON.parse(states.pop()!));
    }
    expect(states).toEqual([]);
});
