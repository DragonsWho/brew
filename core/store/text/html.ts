// Texts of a project are HTML, and a project can come from anybody: nothing of it reaches the page unchecked.
import DOMPurify from 'dompurify';
import { sanitizeArg } from '../state/app.svelte';

/** For {@html}: only the tags and attributes of sanitizeArg are left. */
export const clean = (html: string | undefined): string => DOMPurify.sanitize(html as string, sanitizeArg);

/** The text without tags. A template is inert: <img onerror> in a plain div would run although the div is on no page. */
export function plainText(html: string): string {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content.textContent ?? '';
}
