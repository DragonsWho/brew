// @vitest-environment happy-dom
// What a choice has done to others is taken back with it, and by "clear selected" (known-issues #28).
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { cleanActivated } from '$core/store/engine/activation';
import { loadActivated } from '$core/store/engine/load-build';
import { deselectObject, selectObject } from '$core/store/engine/select';
import { getSelectedObjectId } from '$core/store/text/labels';

const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const load = (objects: any[], row = {}) => initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [],
    rows: [{ id: 'r', title: '', template: 2, objectWidth: 'col-md-4', requireds: [], allowedChoices: 0, currentChoices: 0, objects, ...row }] } as any);
const get = (id: string) => choiceMap.get(id)!.choice;
const DRAW = [
    choice('draw', { activateOtherChoice: true, isActivateRandom: true, numActivateRandom: 1, activateThisChoice: 'many/ON#2' }),
    choice('many', { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: 5, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0 }),
];

it('takes back the uses of a randomly drawn choice', async () => {
    await load(DRAW);
    await selectObject(get('draw'), app.rows[0], { linkedObjects: [] } as any);
    expect(get('many').multipleUseVariable).toBe(2);
    await deselectObject(get('draw'), app.rows[0], { linkedObjects: [] } as any);
    expect(get('many').multipleUseVariable).toBe(0);
});

it('takes them back after a loaded build too', async () => {
    await load(DRAW);
    await selectObject(get('draw'), app.rows[0], { linkedObjects: [] } as any);
    const build = getSelectedObjectId();
    await cleanActivated();
    await loadActivated(build);
    expect(get('many').multipleUseVariable).toBe(2);
    await deselectObject(get('draw'), app.rows[0], { linkedObjects: [] } as any);
    expect(get('many').multipleUseVariable).toBe(0);
});

it('"clear selected" gives rows and choices their template and width back, and forgets them', async () => {
    await load([choice('look', { changeTemplates: true, changeTemplatesList: 'r,other', changeToThisTemplate: 4, changeWidth: true, changeWidthList: 'r,other', changeToThisWidth: 'col-12' }),
        choice('other', { template: 3, objectWidth: 'col-sm-6' })]);
    const row = app.rows[0], look = (item: any) => [item.template, item.objectWidth];
    await selectObject(get('look'), row, { linkedObjects: [] } as any);
    expect([look(row), look(get('other'))]).toEqual([[4, 'col-12'], [4, 'col-12']]);
    await cleanActivated();
    expect([look(row), look(get('other'))]).toEqual([[2, 'col-md-4'], [3, 'col-sm-6']]);

    // The author gives the row another template: "clear" must not bring the old one back.
    row.template = 5;
    await cleanActivated();
    expect(row.template).toBe(5);
});
