// Texts of a project are HTML, and a project can come from anybody: nothing of it reaches the page unchecked.
import DOMPurify from 'dompurify';
import { sanitizeArg } from '../state/app.svelte';

// Of our own, with a lasting config: given with the call, the config is read anew for every text (a quarter of the time of a big row).
const purifier = DOMPurify(window);
purifier.setConfig?.(sanitizeArg); // without a page (a worker, lib/analysis) there is none, and nothing to clean

/** For {@html}: only the tags and attributes of sanitizeArg are left. */
export const clean = (html: string | undefined): string => purifier.sanitize(html as string);

/** The text without tags. A template is inert: <img onerror> in a plain div would run although the div is on no page. */
export function plainText(html: string): string {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content.textContent ?? '';
}
