// @vitest-environment happy-dom
// Points that wait for a card, in files from before the switch and the id were read together (known-issues #41).
import { expect, it } from 'vitest';
import { app } from '$core/store/state/app.svelte';
import { initializeApp } from '$core/store/format/load';
import { readProject } from '$core/store/format/read';
import { checkPointEnable } from '$core/store/engine/requirements';
import { selectObject } from '$core/store/engine/select';

const card = (id: string) => ({ id, title: id, text: '', requireds: [], scores: [], addons: [], groups: [] });
const file = (more: object) => ({
    rows: [{ id: 'r', title: '', titleText: '', allowedChoices: 0, currentChoices: 0, requireds: [], objects: [card('Worlds')] }],
    pointTypes: [
        { id: 'a', name: 'Power', startingSum: 1, activatedId: '', isNotShownPointBar: false },
        { id: 'b', name: 'World', startingSum: 1, activatedId: 'Worlds', isNotShownPointBar: false },
        { id: 'c', name: 'Secret', startingSum: 1, activatedId: '', isNotShownPointBar: true },
    ],
    ...more,
});
const shown = () => app.pointTypes.filter(checkPointEnable).map((point) => point.name);

it('an early file: points with an id wait for it', async () => {
    await initializeApp(readProject(file({})).project);
    expect(shown()).toEqual(['Power']);
    await selectObject(app.rows[0].objects[0], app.rows[0], { linkedObjects: [] } as never);
    expect(shown()).toEqual(['Power', 'World']);
});
it('a later file is taken at its word', async () => {
    for (const more of [{ defaultSelReq: 'choice from' }, { curVolume: 50 }, { version: '2.9.0' }]) {
        await initializeApp(readProject(file(more)).project);
        expect(shown()).toEqual(['Power', 'World']);
    }
});
