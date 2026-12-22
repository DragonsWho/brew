// Which addons of a choice are on the page.
import { app } from '../store/state/app.svelte';
import { checkRequirements } from '../store/engine/requirements';
import type { Choice, Row } from '../store/types';

/** Plain addons or, with `selectable`, the ones with a state of their own; null if there is nothing to show. */
export function shownAddons(row: Row, choice: Choice, selectable: boolean) {
    const list = (choice.addons ?? []).filter((addon) => {
        if (!!addon.isSelectable !== selectable) return false;
        const isEnabled = checkRequirements(addon.requireds) || (!selectable && !!addon.isActive);
        const isRemoved = selectable ? (row.unselAddonRemoved || row.isResultRow) && !addon.isActive : row.unmetAddonRemoved && !isEnabled;
        return !isRemoved && (app.showAllAddons > 0 || ((!addon.hideAddon || choice.isActive) && (addon.showAddon || isEnabled)));
    });
    return list.length > 0 ? list : null;
}
