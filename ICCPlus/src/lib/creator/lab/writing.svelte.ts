// The text being written on the page (InPlaceText.svelte), for the tools beside it (TextTools.svelte), and the open conversation.
import { tick, untrack } from 'svelte';
import { app } from '$core/store/state/app.svelte';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import type { Choice, Row, TextRule } from '$core/store/types';
import { newRule, tidyRules } from '$lib/store/editor/text-marks';
import { rule } from './rule.svelte';

export interface Writing { node: HTMLElement; item: Choice | Row; prop: string; /** Takes over what the tools changed. */ write: () => void; finish: () => void }
export const writing = $state<{ now?: Writing }>({});
export const talk = $state<{ open?: Choice | Row }>({});

export function complain(errors: string[]) {
    if (!errors.length) return;
    snackbarVariables.labelText = errors[0];
    snackbarVariables.isOpen = true;
}

/** Not a guard: to TypeScript a rule of a text and a shared requirement are the same shape. */
export const isTextRule = (data: unknown): boolean => /^if-\d+$/.test((data as TextRule | undefined)?.id ?? '') && !!(data as TextRule).requireds;
/** The panel of requirements for some words; with nothing chosen there they are common words again. */
let asked: Choice | Row | undefined;
export function askWhen(item: Choice | Row, it: TextRule = newRule(item, {})) {
    asked = item;
    rule.data = it as never;
    return it;
}
/** Words for the other case, right behind these; then they are written. */
export async function addOtherwise(id: string) {
    const item = asked as Record<string, any> | undefined;
    for (const prop of ['title', 'text', 'titleText']) {
        const html = item?.[prop];
        if (typeof html !== 'string' || !html.includes(`data-if="${id}"`) || html.includes(`data-not="${id}"`)) continue;
        const template = document.createElement('template');
        template.innerHTML = html;
        const other = document.createElement('span');
        other.setAttribute('data-not', id);
        other.textContent = 'otherwise this';
        template.content.querySelector(`[data-if="${id}"]`)!.after(other);
        item![prop] = template.innerHTML;
        const at = 'objects' in item! ? document.querySelectorAll('.row-header')[app.rows.indexOf(item as Row)] : document.querySelector(`[data-card="${CSS.escape(item!.id)}"]`);
        rule.data = undefined;
        await tick();
        const words = () => at?.querySelector(`[data-not="${id}"]`), field = words()?.closest('.in-place-text');
        field?.dispatchEvent(new Event('write'));
        await tick();
        await tick();
        if (words()) getSelection()?.selectAllChildren(words()!);
        return;
    }
}
export function watchRules() {
    $effect(() => {
        if (rule.data && isTextRule(rule.data)) return;
        untrack(() => { if (asked) tidyRules(asked); });
        asked = undefined;
    });
}
