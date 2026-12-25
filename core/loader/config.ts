// Which loading screen a game has, by its `viewerConfig`.
import type { ViewerConfig } from '../store/types';
import { BACKS, CAT_COLORS, FIRST_LOADER, LIMITS, loaderById, loaderClass, loaderCss, loaderHtml, loaderVars, OWN, PICTURE, pictureArt, SHAPES, WHEEL, wheelOf, type Loader, type LoaderColors, type Wheel, type Words } from './styles';

/** What ICC Plus 2 writes into every new game: who has only this has chosen nothing. */
export const STOCK_RING = {
    loadingType: 'ind1', loadingBgColor: '#232428', loadingBgImage: '', loadingCircleColor: '#d5c999', loadingTrackColor: '#3c3c3c',
    loadingText: 'Loading', loadingTextColor: '#d5c999', loadingTextFont: 'Arial', loadingTextShadow: '#fff000',
} as const;
export const STOCK_TITLE = 'CYOA Brew';
const STOCK_TITLES = ['', STOCK_TITLE, 'CYOA Plus 2'];
export const hasOwnTitle = (title: string | undefined) => !STOCK_TITLES.includes((title ?? '').trim());

export type GameLoader = {
    /** Missing for a ring of ICC its author has changed: it stays as it was, but is no style to choose here. */ loader?: Loader;
    colors: LoaderColors; /** Whose colors; nothing for a ring. */ of?: 'game' | 'style' | 'own'; font: string; type: string; words: Words; /** HTML. */ text: string;
    /** An id of BACKS, `picture`, or nothing for a ring of ICC: its picture is stretched as it was there. */ back?: string;
    /** The second color of the background. */ second: string; image: string; dim: number; blur: number;
    isLow: boolean; zoom: number; /** The author's CSS, after all others. */ css: string;
};

const escaped = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const isHex = (color: string) => /^#[\da-f]{6}/i.test(color);
/** `share` of the second color in the first. */
function mix(first: string, second: string, share: number) {
    if (!isHex(first) || !isHex(second)) return first;
    const part = (color: string, i: number) => parseInt(color.slice(i, i + 2), 16);
    return `#${[1, 3, 5].map((i) => Math.round(part(first, i) * (1 - share) + part(second, i) * share).toString(16).padStart(2, '0')).join('')}`;
}
const ownLoader = (config: ViewerConfig): Loader => ({ ...OWN, art: config.loadingArtImage ? pictureArt(config.loadingArtImage, !!config.loadingArtFills) : config.loadingArt || OWN.art });

/** A project can come from anybody: numbers are numbers here, and within their limits. */
export function wheelIn(config: ViewerConfig): Wheel {
    const it: Wheel = { ...WHEEL, ...config.loadingWheel };
    for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) { const [least, most] = LIMITS[key], n = Number(it[key]); it[key] = Number.isFinite(n) ? Math.min(most, Math.max(least, n)) : WHEEL[key]; }
    it.count = Math.round(it.count);
    return { ...it, shape: SHAPES.includes(it.shape) ? it.shape : WHEEL.shape, isFilling: !!it.isFilling };
}
function styleOf(config: ViewerConfig): Loader {
    if (config.loadingStyle === OWN.id) return ownLoader(config);
    const loader = loaderById(config.loadingStyle) ?? loaderById(FIRST_LOADER)!;
    return loader.id === 'wheel' ? { ...loader, ...wheelOf(wheelIn(config)), ...wheelIn(config).shape === 'cat' ? { isCat: true, colors: CAT_COLORS } : {} } : loader;
}

const FIELD: Record<keyof LoaderColors, 'loadingBgColor' | 'loadingTrackColor' | 'loadingCircleColor' | 'loadingTextColor' | 'loadingTextShadow'> =
    { bg: 'loadingBgColor', track: 'loadingTrackColor', circle: 'loadingCircleColor', color: 'loadingTextColor', shadow: 'loadingTextShadow' };
const ROLES = Object.keys(FIELD) as (keyof LoaderColors)[];
export const colorFields = (colors: LoaderColors) => Object.fromEntries(ROLES.map((role) => [FIELD[role], colors[role]]));

/** `title`: of the game, plain text. `fit`: the colors a style has in this game, if the game has any (loader-colors.ts of the editor).
 *  For a page take it from art.ts: there the author's drawing is cleaned. */
export function loaderOf(given: ViewerConfig, title: string, fit?: (loader: Loader) => LoaderColors | undefined): GameLoader {
    const config = { ...STOCK_RING, ...given }; // a file made by hand may have only some of them
    const isStock = !config.loadingStyle && Object.entries(STOCK_RING).every(([key, value]) => config[key as keyof typeof STOCK_RING] === value);
    const loader = isStock || config.loadingStyle ? styleOf(config) : undefined;
    // A game its author has given a name shows it, also over a drawing that says nothing by itself.
    const words = config.loadingWords ?? (loader && config.loadingText === STOCK_RING.loadingText ? loader.words === 'none' && hasOwnTitle(config.title) ? 'title' : loader.words : 'own');
    const chosen = Object.fromEntries(ROLES.map((role) => [role, config[FIELD[role]]])) as LoaderColors;
    // Without a word about it the colors are the author's own if they are not those of the style.
    const of = loader && (config.loadingColors ?? (isStock || ROLES.every((role) => chosen[role] === loader.colors[role]) ? 'game' : 'own'));
    const colors = !loader || of === 'own' ? chosen : of === 'game' && fit?.(loader) || loader.colors;
    return {
        loader, colors, of, words, text: words === 'none' ? '' : words === 'title' ? escaped(title) : config.loadingText,
        font: isStock && loader ? loader.font : config.loadingTextFont, type: isStock && loader ? loader.type : config.loadingType,
        back: config.loadingBack ?? (loader ? config.loadingBgImage ? PICTURE : 'plain' : undefined),
        second: config.loadingBgColor2 ?? mix(colors.bg, colors.circle, .24), image: config.loadingBgImage, dim: config.loadingBgDim ?? 35, blur: config.loadingBgBlur ?? 0,
        isLow: config.loadingPlace === 'low', zoom: (config.loadingSize ?? 100) / 100, css: config.loadingCss ?? '',
    };
}
/** The fields a style brings along. */
export const fieldsOf = ({ id, colors, font, words, type }: Loader) => ({ loadingStyle: id, ...colorFields(colors), loadingTextFont: font, loadingWords: words, loadingType: type });

const urlOf = (image: string, base: string) => image ? `url("${/^([a-z]+:|\/\/)/i.test(image) ? '' : base}${image.replace(/"/g, '%22')}")` : 'none';
/** The ground of the page. It lies over the game until it has faded away, so nothing may be caught by it. */
function backCss({ back, colors, image, dim, blur }: GameLoader, base: string) {
    if (!back) return '';
    const edge = Math.ceil(blur * 2.5), veil = isHex(colors.bg) ? colors.bg.slice(0, 7) + Math.round(dim * 2.55).toString(16).padStart(2, '0') : 'transparent';
    const isPicture = back === PICTURE && !!image;
    const ground = isPicture ? `linear-gradient(${veil}, ${veil}), ${urlOf(image, base)} 50% 50% / cover no-repeat` : BACKS.find(({ id }) => id === back)?.css ?? 'none';
    return `body:before { position:fixed; inset:${-edge}px; width:auto; height:auto; pointer-events:none; background:${ground}; background-color:var(--bg);${isPicture && blur ? ` filter:blur(${blur}px);` : ''} }\n`;
}

/** For the page of the game: the element and css/loading.css (`css`, as the viewer has it). `base`: from that file to the folder of the game. */
export function writeLoader(element: Element, css: string, it: GameLoader, base = '../'): string {
    const { loader, type, words, isLow } = it;
    element.className = loader ? loaderClass(loader, type) + (words === 'title' && loader.id !== 'title' ? ' loader-named' : '') + (isLow ? ' loader-low' : '') : type;
    element.innerHTML = loader ? loaderHtml(loader, it.text) : `<div>${it.text}</div>`;
    const vars = `${loaderVars(it)} --bg2:${it.second}; --zoom:${it.zoom}; --bgImg:${it.back ? 'none' : urlOf(it.image, base)};`;
    return loaderCss(css, vars, loader, backCss(it, base) + it.css);
}
