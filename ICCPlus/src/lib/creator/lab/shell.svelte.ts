// The frame around the page: one menu and one panel at a time.
import { bar, TOOLS, type Side } from './bar.svelte';

export type Panel = 'look' | 'lists' | 'check' | 'save' | 'settings' | 'arrange' | 'shelf';
export const PANELS: { id: Panel; name: string; what: string; path: string }[] = (['look', 'lists', 'check', 'save'] as const).map((id) => ({ id, name: id === 'look' ? 'Look' : TOOLS[id].label ?? TOOLS[id].name, what: TOOLS[id].what, path: TOOLS[id].path }));
/** Where the panels open. */
export const panelSide = (): Side => bar.panels;
/** One width for all of them, or one would jump to the next. */
export const WIDTH = 384;
/** The panels lie over the game; only a toolbar at that side steps out of their way. */
export const roomFor = (side = panelSide()) => `@media(min-width:651px){:root{--room-${side}:${side === 'top' ? 'min(44vh, 400px)' : `${WIDTH}px`}}}`;
export const shell = $state({ isMenu: false, isFinding: false, /** On a phone: the panels cover all of the page, not its lower half. */ isTall: false });
