// Ready looks for a whole game: colors, fonts, corners, borders, the taken and the locked card, the bar.
// A look is a small set of choices; `styleOf` spreads it over ICC's design fields. tools/unit/looks.test.ts checks that
// every text can be read on what is behind it.

import { addonStyling, backgroundStyling, filterStyling, objectStyling, pointBarStyling, rowStyling, textStyling } from '$core/store/state/styling-defaults';
import type { Styling } from '$core/store/types';

export type Look = {
    name: string;
    mood: 'Light' | 'Dark' | 'Vivid';
    page: string;
    /** Repeated over the page color. */
    pattern?: string;
    /** Head of a row; no `bg`: it stands on the page. */
    head: { bg?: string; gradient?: string; border?: string; title: string; text: string };
    card: { bg: string; gradient?: string; border: string; width?: number; style?: string; title: string; text: string; price: string };
    taken: { bg: string; border: string; title: string; text: string };
    bar: { bg: string; text: string; plus: string; minus: string };
    fonts: [title: string, text: string];
    /** Percent of the title and the text. */
    sizes?: [title: number, text: number];
    radius: number;
    shadow?: { color: string; blur: number; y?: number; spread?: number };
    align?: 'left' | 'center';
};

const svg = (size: number, content: string) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${content}</svg>`)}`;
const dots = (color: string, size = 24, r = 1.4) => svg(size, `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="${color}"/>`);
const grid = (color: string, size = 32) => svg(size, `<path d="M${size} 0H0V${size}" fill="none" stroke="${color}"/>`);
const stripes = (color: string, size = 16) => svg(size, `<path d="M-2 2L2 -2M0 ${size}L${size} 0M${size - 2} ${size + 2}L${size + 2} ${size - 2}" stroke="${color}" stroke-width="2"/>`);
const stars = (color: string) => svg(260, [[20, 40, 1.2], [80, 120, .8], [150, 30, 1], [210, 90, 1.6], [120, 200, 1.1], [40, 220, .7], [230, 190, .9], [180, 150, .6], [60, 70, .6], [245, 20, .7], [100, 20, .5], [15, 150, .9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`).join(''));
const diamonds = (color: string) => svg(48, `<path d="M24 4L44 24L24 44L4 24Z" fill="none" stroke="${color}"/><circle cx="24" cy="24" r="1.500" fill="${color}"/>`);
const waves = (color: string) => svg(60, `<path d="M0 15Q15 0 30 15T60 15M0 45Q15 30 30 45T60 45" fill="none" stroke="${color}" stroke-width="1.500"/>`);
const hearts = (color: string) => svg(64, `<path d="M16 22c-6-5-8-8-5-11 2-2 4-1 5 1 1-2 3-3 5-1 3 3 1 6-5 11zM48 54c-6-5-8-8-5-11 2-2 4-1 5 1 1-2 3-3 5-1 3 3 1 6-5 11z" fill="${color}"/>`);

export const LOOKS: Look[] = [
    { name: 'Clean', mood: 'Light', page: '#F4F5F7', head: { title: '#1B1D22', text: '#4A4E57' }, card: { bg: '#FFFFFF', border: '#E1E4EA', title: '#1B1D22', text: '#3D414A', price: '#6A5312' },
        taken: { bg: '#E4EEFF', border: '#2F6FED', title: '#12305F', text: '#23406F' }, bar: { bg: '#FFFFFF', text: '#1B1D22', plus: '#1D7A46', minus: '#C2283A' }, fonts: ['Inter', 'Inter'], sizes: [150, 95], radius: 14, shadow: { color: '#1B1D2218', blur: 14, y: 3 } },
    { name: 'Parchment', mood: 'Light', page: '#E9DCC0', pattern: dots('#C9B78F66', 18, 1), head: { title: '#4A2C14', text: '#5C4022' }, card: { bg: '#F7EED8', border: '#A98755', width: 2, title: '#4A2C14', text: '#3F2E1C', price: '#7A1F12' },
        taken: { bg: '#E8CF94', border: '#7A1F12', title: '#4A1408', text: '#3A2412' }, bar: { bg: '#4A2C14', text: '#F7EED8', plus: '#F0C860', minus: '#FF9A80' }, fonts: ['IM Fell English SC', 'EB Garamond'], sizes: [175, 115], radius: 3, shadow: { color: '#4A2C1440', blur: 8, y: 3 } },
    { name: 'Storybook', mood: 'Light', page: '#EAF1E4', head: { bg: '#2F5D46', title: '#FFF8E7', text: '#E3EFD9' }, card: { bg: '#FFFDF5', border: '#9DB98C', width: 2, title: '#2F5D46', text: '#36423A', price: '#8A4B12' },
        taken: { bg: '#FBE7B2', border: '#C98A1B', title: '#5B3A05', text: '#4A3A1C' }, bar: { bg: '#2F5D46', text: '#FFF8E7', plus: '#FBE08A', minus: '#FFB199' }, fonts: ['Fraunces', 'Nunito'], sizes: [165, 100], radius: 18, shadow: { color: '#2F5D4626', blur: 12, y: 4 } },
    { name: 'Sakura', mood: 'Light', page: '#FDEFF3', pattern: hearts('#F6CBD838'), head: { title: '#8C2F52', text: '#7A4A5C' }, card: { bg: '#FFFFFF', border: '#F3B9CB', width: 2, title: '#A3355E', text: '#5A3C47', price: '#8C2F52' },
        taken: { bg: '#FBD0DE', border: '#D14B7F', title: '#7A1D44', text: '#5C2338' }, bar: { bg: '#FFFFFF', text: '#8C2F52', plus: '#1D7A5B', minus: '#C2283A' }, fonts: ['Quicksand', 'Quicksand'], sizes: [160, 100], radius: 24, shadow: { color: '#D14B7F22', blur: 14, y: 4 } },
    { name: 'Newspaper', mood: 'Light', page: '#F3F1EA', head: { title: '#111111', text: '#333333' }, card: { bg: '#F3F1EA', border: '#111111', width: 1, title: '#111111', text: '#2A2A2A', price: '#111111' },
        taken: { bg: '#111111', border: '#111111', title: '#FFFFFF', text: '#E8E6DF' }, bar: { bg: '#111111', text: '#F3F1EA', plus: '#F3F1EA', minus: '#FF8A7A' }, fonts: ['Playfair Display', 'Lora'], sizes: [185, 100], radius: 0, align: 'left' },
    { name: 'Seaside', mood: 'Light', page: '#DDF1F6', pattern: waves('#B4DDE8AA'), head: { title: '#0F4C5C', text: '#2B5D6B' }, card: { bg: '#FDFBF5', border: '#8CC7D6', width: 2, title: '#0F4C5C', text: '#2F4A52', price: '#9A4A12' },
        taken: { bg: '#FFE3B8', border: '#E08A3C', title: '#6B3608', text: '#553413' }, bar: { bg: '#0F4C5C', text: '#FDFBF5', plus: '#FFD98A', minus: '#FFB199' }, fonts: ['Comfortaa', 'Nunito'], sizes: [150, 100], radius: 20 },
    { name: 'Midnight gold', mood: 'Dark', page: '#0E1424', pattern: diamonds('#C9A24A14'), head: { title: '#E9C66B', text: '#C6CCDC' }, card: { bg: '#18213A', gradient: '180deg, #1D2846 0%, #141C32 100%', border: '#5C4E2C', width: 1, title: '#F0D48A', text: '#D3D8E6', price: '#E9C66B' },
        taken: { bg: '#3A3014', border: '#E9C66B', title: '#FFE9A8', text: '#F1E8CF' }, bar: { bg: '#0A0F1C', text: '#E9C66B', plus: '#9BE0A8', minus: '#FF8A8A' }, fonts: ['Cinzel', 'EB Garamond'], sizes: [150, 115], radius: 6, shadow: { color: '#00000088', blur: 16, y: 5 } },
    { name: 'Grimoire', mood: 'Dark', page: '#1A1310', pattern: dots('#4A352666', 20, 1), head: { bg: '#2A1D16', border: '#6B4A2C', title: '#E8C99A', text: '#CDB89B' }, card: { bg: '#2A1F18', border: '#7A5632', width: 2, style: 'double', title: '#EBCB96', text: '#DCCBB2', price: '#E0A35A' },
        taken: { bg: '#4C1F1A', border: '#D8743E', title: '#FFD9A0', text: '#F3DDC4' }, bar: { bg: '#120C09', text: '#E8C99A', plus: '#C8D98A', minus: '#F08A6A' }, fonts: ['Pirata One', 'Crimson Text'], sizes: [200, 115], radius: 4, shadow: { color: '#000000AA', blur: 14, y: 4 } },
    { name: 'Vampire', mood: 'Dark', page: '#120608', head: { title: '#F2D9D9', text: '#CFA9AC' }, card: { bg: '#220C11', gradient: '160deg, #2B0F15 0%, #190709 100%', border: '#5E1722', width: 1, title: '#FF9CA4', text: '#E5C8CA', price: '#FFB3A0' },
        taken: { bg: '#6B0F1D', border: '#FF4D5E', title: '#FFFFFF', text: '#FFE1E3' }, bar: { bg: '#0B0304', text: '#F2D9D9', plus: '#E8C27A', minus: '#FF6B78' }, fonts: ['Cormorant Unicase', 'Cormorant Garamond'], sizes: [180, 120], radius: 2, shadow: { color: '#FF20401F', blur: 18 } },
    { name: 'Deep sea', mood: 'Dark', page: '#04171F', pattern: waves('#0F3B4877'), head: { title: '#A8F0EA', text: '#9CC6CC' }, card: { bg: '#08262F', border: '#1B5663', width: 1, title: '#B9F5EE', text: '#C5DDE0', price: '#7FE3D4' },
        taken: { bg: '#0B5B62', border: '#5CF2DE', title: '#FFFFFF', text: '#DDFBF7' }, bar: { bg: '#031118', text: '#A8F0EA', plus: '#8CF0B0', minus: '#FF9B9B' }, fonts: ['Philosopher', 'Nunito Sans'], sizes: [170, 100], radius: 16, shadow: { color: '#00E5D01A', blur: 20 } },
    { name: 'Starship', mood: 'Dark', page: '#080A14', pattern: stars('#C8D4FF'), head: { title: '#E6ECFF', text: '#AAB6D8' }, card: { bg: '#10162AEE', border: '#2E3E6E', width: 1, title: '#C9D7FF', text: '#C2CADF', price: '#8FD0FF' },
        taken: { bg: '#173A78', border: '#6FB6FF', title: '#FFFFFF', text: '#E1EBFF' }, bar: { bg: '#0B0F1E', text: '#C9D7FF', plus: '#7FE8C0', minus: '#FF8FA0' }, fonts: ['Orbitron', 'Exo 2'], sizes: [130, 100], radius: 8, shadow: { color: '#4F8BFF26', blur: 18 } },
    { name: 'Graphite', mood: 'Dark', page: '#1C1D20', head: { title: '#F2F2F3', text: '#B9BBC1' }, card: { bg: '#27292D', border: '#3A3D43', title: '#FFFFFF', text: '#CDCFD4', price: '#E8C27A' },
        taken: { bg: '#33485E', border: '#7DB4EA', title: '#FFFFFF', text: '#E3ECF5' }, bar: { bg: '#141517', text: '#F2F2F3', plus: '#86D9A0', minus: '#FF8F8F' }, fonts: ['Inter', 'Inter'], sizes: [145, 95], radius: 12 },
    { name: 'Royal', mood: 'Dark', page: '#1B1030', pattern: diamonds('#8E6BD81C'), head: { bg: '#2C1A4D', border: '#8E6BD8', title: '#F1E4FF', text: '#CFBDEB' }, card: { bg: '#271842', border: '#563A8C', width: 2, title: '#E5CFFF', text: '#D8CBEC', price: '#F0C96B' },
        taken: { bg: '#53309A', border: '#F0C96B', title: '#FFF3D0', text: '#F2E9FF' }, bar: { bg: '#140A26', text: '#E5CFFF', plus: '#F0C96B', minus: '#FF93A8' }, fonts: ['Cinzel Decorative', 'Spectral'], sizes: [145, 105], radius: 10, shadow: { color: '#0A0416AA', blur: 14, y: 5 } },
    { name: 'Terminal', mood: 'Vivid', page: '#050805', pattern: grid('#0E2A1233', 28), head: { title: '#5CFF7E', text: '#3FCF62' }, card: { bg: '#081008', border: '#1F7A36', width: 1, title: '#7CFF98', text: '#4FE070', price: '#C6FF5C' },
        taken: { bg: '#5CFF7E', border: '#B8FFC8', title: '#021005', text: '#052A0E' }, bar: { bg: '#020402', text: '#5CFF7E', plus: '#C6FF5C', minus: '#FF7A5C' }, fonts: ['VT323', 'Share Tech Mono'], sizes: [210, 100], radius: 0, align: 'left' },
    { name: 'Wasteland', mood: 'Vivid', page: '#1D1A14', pattern: stripes('#2A261C', 20), head: { bg: '#E0A526', title: '#1D1A14', text: '#2B2518' }, card: { bg: '#2B2720', border: '#8A6A24', width: 2, title: '#F2BC45', text: '#DDD3BC', price: '#F2BC45' },
        taken: { bg: '#E0A526', border: '#FFE09A', title: '#1D1A14', text: '#2B2518' }, bar: { bg: '#110F0B', text: '#F2BC45', plus: '#B6D96A', minus: '#FF8659' }, fonts: ['Black Ops One', 'Roboto Condensed'], sizes: [150, 105], radius: 2 },
    { name: 'Neon city', mood: 'Vivid', page: '#0C0618', pattern: grid('#FF2FB317', 40), head: { title: '#FF6AD5', text: '#B9A7E8' }, card: { bg: '#150B2A', gradient: '145deg, #1C0E38 0%, #0E0720 100%', border: '#7A2FF0', width: 2, title: '#4FF3FF', text: '#D5CBF2', price: '#FF8BDD' },
        taken: { bg: '#5A0F6E', border: '#4FF3FF', title: '#FFFFFF', text: '#FBE4FF' }, bar: { bg: '#08030F', text: '#4FF3FF', plus: '#8CFFB0', minus: '#FF6A9A' }, fonts: ['Audiowide', 'Rajdhani'], sizes: [140, 120], radius: 6, shadow: { color: '#B02FFF55', blur: 22 } },
    { name: 'Comic', mood: 'Vivid', page: '#FFD84A', pattern: dots('#F2B705', 14, 3), head: { bg: '#D42A23', border: '#111111', title: '#FFFFFF', text: '#FFFFFF' }, card: { bg: '#FFFFFF', border: '#111111', width: 4, title: '#111111', text: '#222222', price: '#B3201A' },
        taken: { bg: '#1B5FB4', border: '#111111', title: '#FFFFFF', text: '#FFFFFF' }, bar: { bg: '#111111', text: '#FFFFFF', plus: '#FFD84A', minus: '#FF8A7A' }, fonts: ['Bangers', 'Comic Neue'], sizes: [200, 110], radius: 4, shadow: { color: '#111111', blur: 0, y: 6 } },
    { name: 'Candy', mood: 'Vivid', page: '#FFE6F4', pattern: stripes('#FFD3EA', 24), head: { bg: '#FF5FA8', gradient: '90deg, #D92B7D 0%, #8A3FD6 100%', title: '#FFFFFF', text: '#FFFFFF' }, card: { bg: '#FFFFFF', border: '#FF9FCB', width: 3, title: '#B81D69', text: '#54324A', price: '#6B2FB3' },
        taken: { bg: '#C9F5E4', border: '#17B588', title: '#075C43', text: '#0F4635' }, bar: { bg: '#8A3FD6', text: '#FFFFFF', plus: '#C9F5E4', minus: '#FFD0DF' }, fonts: ['Baloo 2', 'Nunito'], sizes: [170, 100], radius: 26 },
    { name: 'Blueprint', mood: 'Vivid', page: '#123A6B', pattern: grid('#FFFFFF1C', 30), head: { title: '#FFFFFF', text: '#CFE1F7' }, card: { bg: '#123A6B', border: '#9CC3F2', width: 1, style: 'dashed', title: '#FFFFFF', text: '#D8E7FA', price: '#FFE08A' },
        taken: { bg: '#F4F8FF', border: '#FFFFFF', title: '#123A6B', text: '#1E416E' }, bar: { bg: '#0B2748', text: '#FFFFFF', plus: '#A8F0C0', minus: '#FFB0A0' }, fonts: ['Rubik', 'IBM Plex Mono'], sizes: [140, 90], radius: 0 },
    { name: 'Ember', mood: 'Vivid', page: '#1A0D08', head: { gradient: '90deg, #8F1D0A 0%, #A8480A 100%', bg: '#8F1D0A', title: '#FFF1DC', text: '#FFE3C4' }, card: { bg: '#2A150D', gradient: '200deg, #3A1B0E 0%, #1F0F09 100%', border: '#8A3A14', width: 2, title: '#FFB45C', text: '#F0D8C4', price: '#FFCF7A' },
        taken: { bg: '#A33C0B', border: '#FFC46B', title: '#FFF4DE', text: '#FFEBD6' }, bar: { bg: '#100704', text: '#FFB45C', plus: '#FFE08A', minus: '#FF8068' }, fonts: ['Almendra', 'Alegreya'], sizes: [190, 110], radius: 8, shadow: { color: '#FF6A1A22', blur: 18 } },
];

/** A new game without a look: quiet greys in the tone of the editor, so cards have an edge from the start. */
export const PLAIN: Record<'light' | 'dark', Look> = {
    light: { name: 'Blank', mood: 'Light', page: '#A6A8AD', head: { title: '#1B1D22', text: '#33363E' }, card: { bg: '#C4C6CB', border: '#6D717C', width: 2, title: '#1B1D22', text: '#2B2E36', price: '#5B1622' },
        taken: { bg: '#E3E5EA', border: '#454955', title: '#1B1D22', text: '#2B2E36' }, bar: { bg: '#8E929D', text: '#1B1D22', plus: '#0F4326', minus: '#6B0F1D' }, fonts: ['Inter', 'Inter'], sizes: [140, 95], radius: 14 },
    dark: { name: 'Blank', mood: 'Dark', page: '#17181B', head: { title: '#F0F0F3', text: '#C6C8CF' }, card: { bg: '#24262B', border: '#565B69', width: 2, title: '#F0F0F3', text: '#D2D4DA', price: '#FF9AA6' },
        taken: { bg: '#3B3F4B', border: '#A9AFC0', title: '#FFFFFF', text: '#E6E7EC' }, bar: { bg: '#0F1012', text: '#E4E5EA', plus: '#8FDCA8', minus: '#FF8F8F' }, fonts: ['Inter', 'Inter'], sizes: [140, 95], radius: 14 },
};

const PARTS = { ...filterStyling, ...textStyling, ...backgroundStyling, ...objectStyling, ...addonStyling, ...rowStyling, ...pointBarStyling };
// The author's layout stays: how wide things are and how much air there is above and below.
const LAYOUT = ['rowMargin', 'rowBodyMarginSides', 'rowBodyMarginTop', 'rowBodyMarginBottom', 'rowHeaderMarginBottom', 'rowTextPaddingX', 'rowTextPaddingY', 'rowButtonXPadding', 'rowButtonYPadding',
    'objectHeight', 'objectMargin', 'removeSpaceAddonIsOn', 'addonMargin', 'addonTitlePaddingIsOn', 'barPadding', 'barMargin', 'barTextPadding', 'barTextMargin',
    'selFilterVisibleIsOn', 'reqFilterVisibleIsOn', 'unselFilterVisibleIsOn']; // the last three hide cards: rules, not looks
const rounded = (prefix: string, radius: number) => Object.fromEntries(['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((corner) => [`${prefix}BorderRadius${corner}`, radius]));

export function styleOf(look: Look): Partial<Styling> {
    const { page, pattern, head, card, taken, bar, fonts: [titleFont, textFont], sizes: [titleSize, textSize] = [160, 100], radius, shadow, align = 'center' } = look;
    const defaults = Object.fromEntries(Object.entries(PARTS).filter(([key]) => !LAYOUT.includes(key)));
    const shade = (prefix: string) => shadow ? { [`${prefix}DropShadowIsOn`]: true, [`${prefix}UseBoxShadowIsOn`]: true, [`${prefix}DropShadowV`]: shadow.y ?? 0, [`${prefix}DropShadowBlur`]: shadow.blur, [`${prefix}DropShadowSpread`]: shadow.spread ?? 0, [`${prefix}DropShadowColor`]: shadow.color } : {};
    const text = (prefix: string, font: string, size: number, color: string, side: string) => ({ [prefix]: font, [`custom${prefix[0].toUpperCase()}${prefix.slice(1)}`]: false, [`${prefix}TextSize`]: size, [`${prefix}Color`]: color, [`${prefix}Align`]: side });
    return {
        ...defaults,
        bgColorIsOn: false, backgroundColor: page, backgroundImage: pattern ?? '', isBackgroundRepeat: !!pattern,
        rowBgColorIsOn: !!head.bg, rowBgColor: head.bg ?? page, rowGradientIsOn: !!head.gradient, rowGradient: head.gradient ?? '',
        rowBorderIsOn: !!head.border, rowBorderColor: head.border ?? card.border, rowBorderWidth: 2, ...rounded('row', radius), ...(head.bg ? shade('row') : {}),
        ...text('rowTitle', titleFont, Math.round(titleSize * 1.3), head.title, 'center'), ...text('rowText', textFont, textSize, head.text, 'center'),
        objectBgColorIsOn: true, objectBgColor: card.bg, objectGradientIsOn: !!card.gradient, objectGradient: card.gradient ?? '',
        objectBorderIsOn: true, objectBorderWidth: card.width ?? 1, objectBorderStyle: card.style ?? 'solid', objectBorderColor: card.border, ...rounded('object', radius), ...shade('object'), objectTextPadding: 12, titlePaddingIsOn: true,
        ...text('objectTitle', titleFont, titleSize, card.title, align), ...text('objectText', textFont, textSize, card.text, align),
        ...text('addonTitle', titleFont, Math.round(titleSize * .75), card.title, align), ...text('addonText', textFont, Math.round(textSize * .95), card.text, align),
        scoreText: textFont, scoreTextSize: Math.round(textSize * .85), scoreTextColor: card.price, scoreTextAlign: align,
        ...rounded('objectImg', Math.max(0, radius - (card.width ?? 1))), ...rounded('rowImg', radius), ...rounded('addonImg', Math.round(radius / 2)),
        selBgColorIsOn: true, selFilterBgColor: taken.bg, selBorderColorIsOn: true, selFilterBorderColor: taken.border, selCTitleColorIsOn: true, selFilterCTitleColor: taken.title,
        selCTextColorIsOn: true, selFilterCTextColor: taken.text, selATitleColorIsOn: true, selFilterATitleColor: taken.title, selATextColorIsOn: true, selFilterATextColor: taken.text,
        selScoreTextColorIsOn: true, selFilterSTextColor: taken.title, reqFilterOpacIsOn: true, reqFilterOpac: 45, reqFilterGrayIsOn: true, reqFilterGray: 60,
        barBackgroundColor: bar.bg, barTextColor: bar.text, barIconColor: bar.text, barPointPos: bar.plus, barPointNeg: bar.minus, barTextFont: textFont,
        multiChoiceTextFont: textFont, backpackBgColor: page,
    };
}
const patterns = new Set(LOOKS.map((look) => look.pattern));
/** A picture the author chose, not a pattern of a look. */
export const isPicture = (image?: string) => !!image && !patterns.has(image);
