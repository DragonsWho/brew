// Styles of a row, a choice and an addon. The project keeps the same design fields for each of them, told apart by a
// prefix: rowBorderWidth, objectBorderWidth, addonBorderWidth. Styles are objects of whole CSS declarations: a later value
// replaces an earlier one of the same name.
import { choiceMap } from '../store/state/app.svelte';
import { snackbarVariables } from '../store/state/ui.svelte';
import { hexToRgba } from '../store/styling/styling';
import type { Row, Styling } from '../store/types';

export type Kind = 'row' | 'object' | 'addon';
/** Selected, not selected, requirements not met: each has its own filters and colors in "Filter Design". */
export type Look = 'sel' | 'unsel' | 'req';
type Css = Record<string, string>;

export const css = (parts: Css) => Object.values(parts).filter(Boolean).join(' ');

export const backgroundImage = (url: string, repeat?: boolean, fitIn?: boolean) =>
    `background-image: url('${url}'); ${repeat ? 'background-repeat: repeat;' : fitIn ? 'background-size: 100% 100%;' : 'background-size: cover;'}`;
export const gradient = (value?: string) => `background-image: linear-gradient(${`${value}`.split(');')[0]});`;

export function borderImage(s: Styling, kind: Kind) {
    const of = (key: string) => s[`${kind}BorderImage${key}`];
    return `border-image: url('${of('')}') ${of('SliceTop')} ${of('SliceRight')} ${of('SliceBottom')} ${of('SliceLeft')} / ${of('Width')}px ${of('Repeat')}; border-style: solid; padding: ${of('Width')}px;`;
}

export const border = (s: Styling, kind: Kind | `${Kind}Img`, color: string = hexToRgba(s[`${kind}BorderColor`])) =>
    `border: ${s[`${kind}BorderWidth`]}px ${s[`${kind}BorderStyle`]} ${color};`;

export function corners(s: Styling, kind: Kind | `${Kind}Img`) {
    const unit = s[`${kind}BorderRadiusIsPixels`] ? 'px' : '%';
    return `border-radius: ${['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => `${s[`${kind}BorderRadius${corner}`]}${unit}`).join(' ')};`;
}

function shadow(s: Styling, kind: Kind, spread: boolean) {
    const of = (key: string) => s[`${kind}DropShadow${key}`];
    return `${of('H')}px ${of('V')}px ${of('Blur')}px ${spread ? `${of('Spread')}px ` : ''}${hexToRgba(of('Color'))}`;
}
export const boxShadow = (s: Styling, kind: Kind) => `box-shadow: ${shadow(s, kind, true)};`;
export const dropShadow = (s: Styling, kind: Kind) => `drop-shadow(${shadow(s, kind, false)})`;

const FILTERS: [field: string, name: string, unit: string][] = [
    ['Blur', 'blur', 'px'], ['Bright', 'brightness', '%'], ['Cont', 'contrast', '%'], ['Gray', 'grayscale', '%'], ['Hue', 'hue-rotate', 'deg'],
    ['Invert', 'invert', '%'], ['Opac', 'opacity', '%'], ['Satur', 'saturate', ''], ['Sepia', 'sepia', '%'],
];
export const filtersOf = (filter: Styling, look: Look) => FILTERS
    .filter(([field]) => filter[`${look}Filter${field}IsOn`])
    .map(([field, name, unit]) => `${name}(${filter[`${look}Filter${field}`]}${unit})`);
export const filterCss = (filters: string[]) => (filters.length > 0 ? `filter: ${filters.join(' ')};` : '');

/** Gradient of the look: objectGradient, objectGradientOnSelect, objectGradientOnReq. */
export function lookGradient(s: Styling, kind: 'object' | 'addon', look: Look) {
    const value = s[`${kind}Gradient${{ unsel: '', sel: 'OnSelect', req: 'OnReq' }[look]}`];
    return s[`${kind}GradientIsOn`] && value ? gradient(value) : undefined;
}

/** Radius of a corner inside the choice's border: for parts that lie in that corner. */
export function innerCorner(s: Styling, corner: 'TopLeft' | 'TopRight' | 'BottomLeft' | 'BottomRight') {
    const radius = s[`objectBorderRadius${corner}`];
    return s.objectBorderRadiusIsPixels && s.objectBorderWidth && radius ? radius - s.objectBorderWidth : radius;
}

/** Color of the look in "Filter Design", if it has one there. */
export function lookColor(filter: Styling, look: Look, what: 'Bg' | 'Border' | 'ImgBorder' | 'CTitle' | 'CText' | 'ATitle' | 'AText' | 'SText') {
    if (look === 'unsel' || !filter[`${look}${what === 'SText' ? 'ScoreText' : what}ColorIsOn`]) return undefined;
    return hexToRgba(filter[`${look}Filter${what}Color`]);
}

/** Can a text that stands so begin its paragraphs further in? In the middle or at the right it would only look crooked. */
export const canIndent = (align: unknown) => align === 'left' || align === 'justify';
// `each-line`: after every line break too, as in a book; a browser that does not know it keeps the first line. `--indent` is for the editor (InPlaceText).
function indentCss(em: unknown, align: unknown) {
    const size = Number(em);
    return size > 0 && canIndent(align) ? `--indent: ${size}em; text-indent: ${size}em; text-indent: ${size}em each-line;` : '';
}

export function textCss(text: Styling, of: 'rowTitle' | 'rowText' | 'objectTitle' | 'objectText' | 'addonTitle' | 'addonText' | 'scoreText', color?: string): Css {
    const wrap = of === 'scoreText' ? '' : `white-space: ${of.endsWith('Title') ? 'pre-line' : 'pre-wrap'}; `;
    const size = text[of === 'scoreText' ? 'scoreTextSize' : `${of}TextSize`];
    return {
        font: `${wrap}font-family: '${text[of]}'; font-size: ${size}%; text-align: ${text[`${of}Align`]};`,
        color: `color: ${color ?? hexToRgba(text[`${of}Color`])};`,
        indent: indentCss(text[`${of}Indent`], text[`${of}Align`]),
    };
}

export function imageCss(s: Styling, kind: Kind, height?: number, borderColor?: string) {
    const img = (key: string) => s[`${kind}Img${key}`];
    const image = (key: string) => s[`${kind}Image${key}`];
    return css({
        size: `width: ${image('Width')}%; margin-top: ${image('MarginTop')}%; margin-bottom: ${image('MarginBottom')}%;`,
        fit: img('ObjectFillIsOn') ? `object-fit: ${img('ObjectFillStyle')};` : '',
        height: img('ObjectFillIsOn') && (height || img('ObjectFillHeight')) ? `height: ${height || img('ObjectFillHeight')}px;` : '',
        radius: corners(s, `${kind}Img`),
        overflow: img('OverflowIsOn') ? 'overflow: hidden;' : '',
        border: img('BorderIsOn') ? border(s, `${kind}Img`, borderColor || undefined) : '',
    });
}

/** The row an item is shown in may be a copy (backpack, group row): the engine needs the row it belongs to. */
export const ownRow = (row: Row, id: string) => (row.isResultRow || row.isGroupRow ? (choiceMap.get(id)?.row ?? row) : row);

/** Right click on an image that has a tooltip with its source. */
export function copyTooltip(text?: string) {
    if (!text) return;
    const say = (label: string) => {
        snackbarVariables.labelText = label;
        snackbarVariables.isOpen = true;
    };
    navigator.clipboard.writeText(text).then(() => say('Tooltip copied to clipboard.')).catch(() => {
        console.log(text);
        say('Tooltip text logged to developer console.');
    });
}
