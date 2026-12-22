// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { selectedOneLess, selectedOneMore } from '$core/store/engine/select';
import { loadActivated } from '$core/store/engine/load-build';
import { getSelectedObjectId } from '$core/store/text/labels';

// known-issues #21: from the third use on, a loaded build gave a use the choices drawn by the next ones too.
const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });
const c = (id: string) => choiceMap.get(id)!.choice as any;

it('a loaded build gives every use the choices it has drawn', async () => {
  const targets = ['a', 'b', 'c', 'd'];
  await initializeApp({
    ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4',
    rows: [{ id: 'r', title: '', requireds: [], allowedChoices: 0, currentChoices: 0, objects: [
      choice('dice', { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesMinus: 0, numMultipleTimesPluss: 9, activateOtherChoice: true, activateThisChoice: targets.join(','), isActivateRandom: true, numActivateRandom: 1 }),
      ...targets.map((id) => choice(id)),
    ] }],
  } as any);
  const row = (app as any).rows[0];
  for (let i = 0; i < 4; i++) await selectedOneMore(c('dice'), row, { linkedObjects: [] } as any);
  const drawn = JSON.parse(JSON.stringify(c('dice').activatedRandomMul)).map((l: string[]) => l.map((s) => s.split('/')[0]));
  expect(drawn.flat().length).toBe(4);

  await loadActivated(getSelectedObjectId());
  expect(c('dice').activatedRandomMul.map((l: string[]) => l.map((s) => s.split('/')[0]))).toEqual(drawn);
  for (let i = 0; i < 4; i++) await selectedOneLess(c('dice'), row, { linkedObjects: [] } as any);
  expect(targets.filter((id) => c(id).isActive)).toEqual([]);
});
