// @vitest-environment happy-dom
// A counter below zero gives points; coming back to zero takes them again (known-issues #42).
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp, pointTypeMap } from '$core/store/state/app.svelte';
import { selectObject, selectedOneLess, selectedOneMore } from '$core/store/engine/select';

const score = (more = {}) => ({ id: 'p', idx: 's', value: 2, type: '', requireds: [] as any[], ...more });
async function start(price: object) {
    const card = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', pointTypes: [{ id: 'p', name: 'p', startingSum: 10, initValue: 10 }],
        rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects: [card('key'),
            card('a', { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: 2, numMultipleTimesMinus: -2, initMultipleTimesMinus: -2, scores: [price] })] }],
    } as any);
    const get = (id: string) => choiceMap.get(id)!.choice, options = () => ({ linkedObjects: [] }) as any, sums: number[] = [];
    return async (steps: string) => {
        for (const step of steps) {
            if (step === 'k') await selectObject(get('key'), app.rows[0], options());
            else await (step === '+' ? selectedOneMore : selectedOneLess)(get('a'), app.rows[0], options());
            sums.push(pointTypeMap.get('p')!.startingSum);
        }
        return sums;
    };
}

it('gives and takes the same', async () => expect(await (await start(score()))('--++++----')).toEqual([12, 14, 12, 10, 8, 6, 8, 10, 12, 14]));
it('with a price that grows', async () => expect(await (await start(score({ multiplyByTimes: true })))('--++')).toEqual([14, 20, 14, 10]));
it('takes back what was given, whatever the price needs by then', async () => {
    const needsKey = { type: 'id', required: false, reqId: 'key', requireds: [], orRequired: [], orRequireds: [] };
    expect((await (await start(score({ requireds: [needsKey], isNotRecalculatable: true })))('-k+')).at(-1)).toBe(10);
});
