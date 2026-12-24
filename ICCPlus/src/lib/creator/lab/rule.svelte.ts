// The requirements being set by clicking choices on the page (RuleEditor.svelte).
import { app, choiceMap } from '$core/store/state/app.svelte';
import { dlgVariables } from '$core/store/state/ui.svelte';
import type { Choice, Row } from '$core/store/types';
import { isScore, isRow, type Target } from '$lib/store/editor/requirements';
import { whyClosed, type Reason } from '$lib/store/editor/why';
import { lab } from './flags.svelte';

export const rule = $state<{ data: Target | undefined }>({ data: undefined });

/** Every "new requirement" button opens the old dialog; for what stands on the page the simple panel takes its place. */
export function takeOver() {
    const data = dlgVariables.data as Target | undefined;
    if (!lab('rules') || dlgVariables.currentDialog !== 'appRequirement' || dlgVariables.isWord || !data) return;
    if (!isRow(data) && !isScore(data) && !('addons' in data) && !('parentId' in data)) return;
    dlgVariables.currentDialog = 'none';
    rule.data = rule.data === data ? undefined : data;
}

/** While cards are chosen on the page they can be chosen in the list of sections, too (ProjectMenu.svelte): its cards have `data-pick`. */
export const LIST = '.project-menu, .corner';
export const pickedIn = (el: Element) => el.closest<HTMLElement>('[data-pick]')?.dataset.pick;
/** How a chosen card looks there. */
export const markInList = (id: string, color: string, word = '') => `[data-pick="${CSS.escape(id)}"]{box-shadow:inset 4px 0 ${color} !important}` + (word && `[data-pick="${CSS.escape(id)}"]::after{content:${JSON.stringify(word)};flex:none;margin-left:auto;padding:0 8px;border-radius:9px;background:${color};color:#fff;font:600 11.5px/1.6 system-ui}`);

/** Why a card did not answer a click (WhyClosed.svelte). */
export const why = $state<{ open?: { choice: Choice; reasons: Reason[]; at: HTMLElement; x: number } }>({});
const WAIT = 90; // ms: a full row first lets go of another card
export function askWhy(e: MouseEvent, choice: Choice, row: Row) {
    why.open = undefined;
    const at = (e.target as Element).closest<HTMLElement>('[data-card]'), x = e.clientX;
    if (!lab('rules') || !at || choice.isActive || rule.data) return;
    setTimeout(() => {
        if (choice.isActive || choice.selectDelayTimer || !at.isConnected || document.querySelector('.mdc-dialog--open')) return;
        const reasons = whyClosed(choice, row);
        if (reasons.length) why.open = { choice, reasons, at, x };
    }, WAIT);
}

/** To the card on the page, or to its row if the card is not there. */
export function showCard(id: string) {
    const card = document.querySelector(`[data-card="${CSS.escape(id)}"]`) ?? document.getElementById('studio-row-' + app.rows.indexOf(choiceMap.get(id)?.row as Row));
    card?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
