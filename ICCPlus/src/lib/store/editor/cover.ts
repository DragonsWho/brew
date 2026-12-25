// The cover of the game: the picture of its card on cyoa.cafe. The same as all tools of the site make (ScreenshotStudio.tsx there): a page
// 1920 wide seen through a frame of 3:4, kept as WebP of 960 x 1280.
import { app } from '$core/store/state/app.svelte';
import { cut, type Shape, type View } from './crop';
import { keepDraft } from './drafts.svelte';

export const PAGE = { width: 1920, height: 2560 };
const SIZE = 960, QUALITY = .8;
export const RATIO = PAGE.width / PAGE.height;

export const cutCover = (image: HTMLImageElement, shape: Shape, view: View) => cut(image, shape, view, { largest: SIZE, quality: QUALITY });
export async function setCover(src: string) {
    if (src) app.editorCover = src;
    else delete app.editorCover;
    await keepDraft(true);
}
export const coverFile = async () => app.editorCover ? (await fetch(app.editorCover)).blob() : undefined;

/** The pictures of the game it can be made of, as they stand on the page, each once. */
export function picturesOfGame(): string[] {
    const all = app.rows.flatMap((row) => [row.image, ...row.objects.flatMap((card) => [card.image, ...card.addons.map(({ image }) => image)])]);
    return [...new Set([...all, ...(app.pictures ?? []).map(({ image }) => image), app.styling.isBackgroundRepeat ? '' : app.styling.backgroundImage])].filter((src): src is string => !!src && !src.startsWith('data:image/gif'));
}
