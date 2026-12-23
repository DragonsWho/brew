// The frame around the page (lab flags next-menu, top-bar, panels-left): one menu and one panel at a time.
import { lab } from './flags.svelte';

export type Panel = 'look' | 'lists' | 'check' | 'save' | 'settings';
export const PANELS: { id: Panel; name: string; what: string; path: string }[] = [
    { id: 'look', name: 'Look', what: 'Colors, fonts, frames', path: 'M20 3L9.500 13.500M7 13.500c-3 0-3.500 2-3.500 4S3 20.500 2 21c5 .8 8-1 8-4 0-2-1.200-3.500-3-3.500z' },
    { id: 'lists', name: 'Points and lists', what: 'Points, groups, words, sounds', path: 'M4 6h.01M9 6h11M4 12h.01M9 12h11M4 18h.01M9 18h11' },
    { id: 'check', name: 'Check', what: 'Broken rules, test builds', path: 'M4 12l5 5L20 6' },
    { id: 'save', name: 'Save and open', what: 'File, drafts, web page', path: 'M12 3v12M7 10l5 5 5-5M4 19h16' },
];
/** The panels stand where the menu was: a press there changes what is inside, not the side of the screen. */
export const isLeft = () => lab('panels-left');
/** One width for all of them, or the page would jump from one panel to the next. */
export const widthOf = (own: number) => (lab('next-menu') || lab('top-bar') || isLeft() ? 384 : own);
/** The page makes room for a panel. */
export function roomFor(width: number) {
    const side = isLeft() ? 'left' : 'right', bar = isLeft() ? '' : `aside[aria-label="Insert tools"]{right:${width + 20}px !important}`;
    return `@media(min-width:1000px){.ab-0{margin-${side}:${width}px}.ab-0 .pointBar{width:calc(100% - ${width}px) !important;${side}:${width}px !important}${bar}}`;
}
export const shell = $state({ isMenu: false });
