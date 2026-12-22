// The requirements being set by clicking choices on the page (RuleEditor.svelte).
import { dlgVariables } from '$core/store/state/ui.svelte';
import { isScore, isRow, type Target } from '$lib/store/editor/requirements';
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
