// @vitest-environment happy-dom
// The viewer remembers only what the reader has changed, not the values of the game that was open (known-issues #26).
import { expect, it } from 'vitest';
import { app } from '$core/store/state/app.svelte';
import { viewerSettings } from '$core/store/state/ui.svelte';
import { currentSettings, keepChangedSettings, restoreSettings } from '$core/store/persist/reader-settings';

it('keeps changed settings only, all of them', () => {
    app.smallerScreenPx = 500;
    keepChangedSettings(currentSettings());

    const before = currentSettings();
    viewerSettings.allowDeselect = viewerSettings.isSingleFile = true;
    app.styling.backPackWidth = 900;
    keepChangedSettings(before);

    // another game on the same site
    viewerSettings.allowDeselect = viewerSettings.isSingleFile = false;
    app.styling.backPackWidth = 1400;
    app.smallerScreenPx = 720;
    app.backpack = [{ id: 'b', isResultRow: true, isInfoRow: true, objects: [] } as any];
    restoreSettings();
    expect(currentSettings()).toMatchObject({ allowDeselect: true, isSingleFile: true, backPackWidth: 900, smallerScreenPx: 720 });
    expect(app.backpack[0].isInfoRow).toBe(false);
});
