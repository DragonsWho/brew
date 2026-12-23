// The text being written on the page (InPlaceText.svelte), for the tools beside it (TextTools.svelte), and the open conversation.
import { untrack } from 'svelte';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import type { Choice, Row, TextRule } from '$core/store/types';
import { newRule, tidyRules } from '$lib/store/editor/text-marks';
import { rule } from './rule.svelte';

export interface Writing { node: HTMLElement; item: Choice | Row; prop: string; /** Takes over what the tools changed. */ write: () => void; finish: () => void }
export const writing = $state<{ now?: Writing }>({});
export const talk = $state<{ open?: Choice }>({});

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
export function watchRules() {
    $effect(() => {
        if (rule.data && isTextRule(rule.data)) return;
        untrack(() => { if (asked) tidyRules(asked); });
        asked = undefined;
    });
}
