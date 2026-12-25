// "Taken by itself as soon as it can be", switched on or off in the editor: the game on the page follows at once.
import { choiceMap, tmpActivatedMap } from '$core/store/state/app.svelte';
import { deselectObject, selectObject, selectedOneMore } from '$core/store/engine/select';
import type { Choice, ChoiceOptions, Row } from '$core/store/types';

const OPTIONS: ChoiceOptions = { linkedObjects: [], mainDiv: undefined, bCreatorMode: true, isBackpack: false, isOverDlg: false, isOverImg: false };

/** After `isTakenAtStart` was set: the page shows the game as it begins. */
export function followStart(choice: Choice, options = { ...OPTIONS, linkedObjects: [] } as ChoiceOptions) {
    const row = choiceMap.get(choice.id)?.row;
    if (!row || !choice.isTakenAtStart || choice.isActive) return;
    void (choice.isSelectableMultiple ? selectedOneMore : selectObject)(choice, row, options);
}
/** After `isAutoActive` was set or taken away. */
export function followAutoActive(choice: Choice, row = choiceMap.get(choice.id)?.row as Row, options = { ...OPTIONS, linkedObjects: [] } as ChoiceOptions) {
    if (choice.isAutoActive) {
        delete choice.isNotSelectable;
        delete choice.selectOnce;
        delete choice.isImageUpload;
        delete choice.notDeselectedByClean;
        delete choice.activateAfterReset;
        delete choice.isTakenAtStart;
        delete choice.isSelectDelayed;
        delete choice.selectDelayTime;
        if (!choice.isActive) {
            selectObject(choice, row, options);
            if (choice.isActive) choice.forcedActivated = true;
        }
        if (!choice.isActive) tmpActivatedMap.set(choice.id, { multiple: 0 });
    } else {
        delete choice.isAutoActive;
        delete choice.forcedActivated;
        tmpActivatedMap.delete(choice.id);
        if (choice.isActive) deselectObject(choice, row, { ...options, isOverDlg: true, linkedObjects: [] });
    }
}
