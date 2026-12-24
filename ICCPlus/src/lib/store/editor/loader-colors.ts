// The loading screen wears the colors of the game: it follows the palette until the author chooses other ones.
import { safeLoader } from '$core/loader/art';
import { CAT_COLORS, type Loader, type LoaderColors } from '$core/loader/styles';
import { app, defaultApp } from '$core/store/state/app.svelte';
import type { App, Styling } from '$core/store/types';
import { PLAIN } from '$lib/creator/lab/looks';
import { readable } from './color';
import { tabTitle } from './drafts.svelte';
import { isDarkColor, mix, readPalette } from './palette';

/** A blank game has no colors yet: there a style keeps its own. */
const isUnpainted = (s: Styling) => [PLAIN.light, PLAIN.dark].some(({ page, card }) => s.backgroundColor === page && s.objectBgColor === card.bg && s.objectBorderColor === card.border && s.scoreTextColor === card.price)
    || s.scoreTextColor === defaultApp.styling.scoreTextColor && s.objectTitleColor === defaultApp.styling.objectTitleColor && ['#999999FF', defaultApp.styling.backgroundColor].includes(s.backgroundColor);

export function fitTo(s: Styling): (loader: Loader) => LoaderColors | undefined {
    if (isUnpainted(s)) return () => undefined;
    const { page, accent, border, title, rowTitle } = readPalette(s);
    const color = readable(rowTitle ?? title, [page]), circle = readable(accent, [page], 3), track = readable(mix(border, page, .6), [page], 1.3); // quiet: what is loaded has to stand out
    return ({ glow, isCat }) => isCat ? { ...CAT_COLORS, bg: page, color } // a cat is a cat in every game: its fur is changed only by hand
        : { bg: page, track, circle, color, shadow: glow === 'none' ? page : glow === 'second' ? mix(circle, isDarkColor(page) ? '#ffffff' : page, .45) : accent };
}
export const loaderOfGame = (project: App = app) => safeLoader(project.viewerConfig, tabTitle(), fitTo(project.styling));
