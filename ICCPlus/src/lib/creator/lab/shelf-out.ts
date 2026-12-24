// Onto the shelf from a window: it says so, and Ctrl+V puts it on the page, here or in another tab.
import type { Choice, Requireds, Row } from '$core/store/types';
import { cardThing, rowThing, rulesThing, shelve, type Thing } from '$lib/store/editor/shelf.svelte';
import { showSnack } from '$lib/store/editor/ui-misc';
import { t } from '$lib/store/editor/words.svelte';

/** For the event of copying that comes at once (PageKeys.svelte). */
export const out: { now?: Thing } = {};
export function putAway(thing: Thing) {
    if (Array.isArray(thing.data) && !thing.data.length) return;
    shelve(thing);
    showSnack(t('On the shelf.'));
    out.now = thing;
    try { document.execCommand('copy'); } catch { /* it is on the shelf all the same */ }
    out.now = undefined;
}
/** Dropped there. */
export function putOver(thing: Thing) {
    shelve(thing);
    showSnack(t('On the shelf.'));
}
export const shelveCard = (choice: Choice) => putAway(cardThing(choice));
export const shelveRow = (row: Row) => putAway(rowThing(row));
export const shelveRules = (list: Requireds[]) => putAway(rulesThing(list));
/** Over the panel of the shelf or its button. */
export const isOverShelf = (x: number, y: number) => document.elementsFromPoint(x, y).some((el) => el.matches('[data-shelf]') || el.classList.contains('drawer') && !!el.querySelector('[data-shelf]'));
