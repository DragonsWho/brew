// The loading screen of a game as it may stand on a page: a project can come from anybody, and its drawing is code.
import DOMPurify from 'dompurify';
import type { ViewerConfig } from '../store/types';
import { loaderOf, type GameLoader } from './config';
import { OWN, type Loader, type LoaderColors } from './styles';

const purifier = DOMPurify(window);
// These two are left out by DOMPurify for what they can lead to; without that they are what a drawing is made of.
purifier.addHook('afterSanitizeAttributes', (node) => {
    const name = node.nodeName.toLowerCase();
    if (name === 'use') for (const key of ['href', 'xlink:href']) if (!(node.getAttribute(key) ?? '#').startsWith('#')) node.removeAttribute(key);
    if (name === 'animate' && /href|^on/i.test(node.getAttribute('attributeName') ?? '')) node.remove();
});
/** SVG, HTML and <style>; no scripts. */
export const cleanArt = (code: string): string => purifier.sanitize(code, { ADD_TAGS: ['use', 'animate'], ADD_ATTR: ['attributeName', 'pathLength'], FORCE_BODY: true });

export function safeLoader(config: ViewerConfig, title: string, fit?: (loader: Loader) => LoaderColors | undefined): GameLoader {
    const it = loaderOf(config, title, fit);
    it.text = DOMPurify.sanitize(it.text);
    if (it.loader?.id === OWN.id) it.loader = { ...it.loader, art: cleanArt(it.loader.art) };
    return it;
}
