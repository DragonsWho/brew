// Which loading screen a game has, by its `viewerConfig`.
import type { ViewerConfig } from '../store/types';
import { FIRST_LOADER, loaderById, loaderClass, loaderCss, loaderHtml, loaderVars, type Loader, type LoaderColors } from './styles';

/** What ICC Plus 2 writes into every new game: who has only this has chosen nothing. */
export const STOCK_RING = {
    loadingType: 'ind1', loadingBgColor: '#232428', loadingBgImage: '', loadingCircleColor: '#d5c999', loadingTrackColor: '#3c3c3c',
    loadingText: 'Loading', loadingTextColor: '#d5c999', loadingTextFont: 'Arial', loadingTextShadow: '#fff000',
} as const;
export const STOCK_TITLE = 'CYOA Brew';
const STOCK_TITLES = ['', STOCK_TITLE, 'CYOA Plus 2'];
export const hasOwnTitle = (title: string | undefined) => !STOCK_TITLES.includes((title ?? '').trim());

/** `loader` is missing for the ring of ICC, which stays as its author made it. */
export type GameLoader = { loader?: Loader; colors: LoaderColors; font: string; type: string; text: string; image: string };

/** `title`: of the game; the loader that is only a title shows it where the author wrote nothing else. */
export function loaderOf(config: ViewerConfig, title: string): GameLoader {
    const isStock = !config.loadingStyle && Object.entries(STOCK_RING).every(([key, value]) => config[key as keyof typeof STOCK_RING] === value);
    const loader = loaderById(isStock ? FIRST_LOADER : config.loadingStyle);
    const text = loader && !loader.art && config.loadingText === STOCK_RING.loadingText ? title : config.loadingText;
    if (isStock && loader) return { loader, colors: loader.colors, font: loader.font, type: 'ind2', text, image: '' };
    return {
        loader, text, font: config.loadingTextFont, type: config.loadingType, image: config.loadingBgImage,
        colors: { bg: config.loadingBgColor, track: config.loadingTrackColor, circle: config.loadingCircleColor, color: config.loadingTextColor, shadow: config.loadingTextShadow },
    };
}
/** The fields a style brings along. */
export const fieldsOf = ({ id, colors, font }: Loader) => ({
    loadingStyle: id, loadingBgColor: colors.bg, loadingTrackColor: colors.track, loadingCircleColor: colors.circle,
    loadingTextColor: colors.color, loadingTextShadow: colors.shadow, loadingTextFont: font,
});

/** For the page of the game: the element and css/loading.css (`css`, as the viewer has it). `text` of `it` is clean by now. */
export function writeLoader(element: Element, css: string, it: GameLoader): string {
    element.className = it.loader ? loaderClass(it.loader, it.type) : it.type;
    element.innerHTML = it.loader ? loaderHtml(it.loader, it.text) : `<div>${it.text}</div>`;
    return loaderCss(css, `${loaderVars(it)} --bgImg:${it.image ? `url("../${it.image}")` : 'none'};`, it.loader);
}
