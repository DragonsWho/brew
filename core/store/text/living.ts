// Words that are there only sometimes: <span data-if="if-1">, or data-not for the other case. The conditions stand beside the text
// (`textRules` of its card or row) as common requirements, so whatever follows a renamed id follows here too.
import { checkRequirements } from '../engine/requirements';
import type { TextRule } from '../types';

export const RULE = '[data-if], [data-not]';
export const ruleOf = (el: Element) => el.getAttribute('data-if') ?? el.getAttribute('data-not') ?? '';

/** Is this part to be seen now? One whose condition is gone or empty is. */
export function isShown(el: Element, rules: TextRule[] | undefined): boolean {
    const rule = rules?.find(({ id }) => id === ruleOf(el));
    if (!rule?.requireds?.length) return true;
    return checkRequirements(rule.requireds) === el.hasAttribute('data-if');
}

/** The text as it is to be read now. */
export function shownText(html: string, rules: TextRule[] | undefined): string {
    if (!rules?.length || !/data-(if|not)=/.test(html)) return html;
    const template = document.createElement('template');
    template.innerHTML = html;
    for (const el of template.content.querySelectorAll(RULE)) if (!isShown(el, rules)) el.remove();
    return template.innerHTML;
}
