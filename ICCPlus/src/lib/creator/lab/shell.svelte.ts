// The frame around the page (lab flags next-menu, top-bar, panels-left, own-bar): one menu and one panel at a time.
import { bar, isOwn, TOOLS, type Side } from './bar.svelte';
import { lab } from './flags.svelte';

export type Panel = 'look' | 'lists' | 'check' | 'save' | 'settings' | 'arrange';
export const PANELS: { id: Panel; name: string; what: string; path: string }[] = (['look', 'lists', 'check', 'save'] as const).map((id) => ({ id, name: id === 'look' ? 'Look' : TOOLS[id].label ?? TOOLS[id].name, what: TOOLS[id].what, path: TOOLS[id].path }));
/** Where the panels open. */
export const panelSide = (): Side => (isOwn() ? bar.panels : lab('panels-left') ? 'left' : 'right');
/** The panels stand where the menu was: a press there changes what is inside, not the side of the screen. */
export const isLeft = () => panelSide() === 'left';
/** The new menu, whatever stands around it. */
export const isNewFrame = () => lab('next-menu') || lab('top-bar') || isOwn();
/** One width for all of them, or the page would jump from one panel to the next. */
export const widthOf = (own: number) => (isNewFrame() || isLeft() ? 384 : own);
/** The page makes room for a panel; `--room-<side>` tells the toolbar how much. */
export function roomFor(width: number) {
    const side = panelSide();
    if (side === 'top') return '@media(min-width:651px){:root{--room-top:min(44vh, 400px)}.ab-0{padding-top:var(--room-top)}html{scroll-padding-top:var(--room-top)}}';
    const tools = side === 'left' ? '' : `aside[aria-label="Insert tools"]:not(.own){right:${width + 20}px !important}`;
    return `@media(min-width:1000px){:root{--room-${side}:${width}px}.ab-0{margin-${side}:${width}px}.ab-0 .pointBar{width:calc(100% - ${width}px) !important;${side}:${width}px !important}${tools}}`;
}
export const shell = $state({ isMenu: false, isFinding: false });
