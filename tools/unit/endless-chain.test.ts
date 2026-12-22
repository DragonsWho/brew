// @vitest-environment happy-dom
// Choices that select each other without end are stopped (known-issues #23), and the next click works again.
import { expect, it } from 'vitest';
import { initializeApp } from '$core/store/format/load';
import { app, choiceMap, defaultApp } from '$core/store/state/app.svelte';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { selectObject } from '$core/store/engine/select';

const choice = (id: string, more = {}) => ({ id, title: id, addons: [], scores: [], groups: [], requireds: [], multipleUseVariable: 0, ...more });

it('stops a choice that selects its neighbour and its own addon in a row that allows one', async () => {
    const addon = { ...choice('A1'), parentId: 'A', isSelectable: true };
    await initializeApp({ ...JSON.parse(JSON.stringify(defaultApp)), version: '2.11.4', rows: [{
        id: 'r', title: '', requireds: [], allowedChoices: 1, currentChoices: 0,
        objects: [choice('A', { addons: [addon], activateOtherChoice: true, activateThisChoice: 'B,A1', isAllowDeselect: true }), choice('B'), choice('C')],
    }] } as any);
    const click = async (id: string) => {
        await selectObject(choiceMap.get(id)!.choice, app.rows[0], { linkedObjects: [] } as any);
        await new Promise((r) => setTimeout(r, 5));
    };

    await click('A');
    expect(snackbarVariables.labelText).toContain('Stopped');

    snackbarVariables.labelText = '';
    await click('C');
    expect(choiceMap.get('C')!.choice.isActive).toBe(true);
    expect(snackbarVariables.labelText).toBe('');
}, 20_000);
