// Every detail of the look, for the same form as the other settings (Fields.svelte): the twelve design windows of ICC in one table.
import { borderImageRepeat, borderStyles } from '../options';
import { FONTS, useFonts } from '$lib/store/editor/fonts';
import { textFonts } from '$lib/store/editor/state.svelte';
import { LOOKS } from './looks';
import { canIndent } from '$core/shared/item-style';
import type { Field, Item, Option } from './fields';

type Bare = Omit<Field, 'group'>;
const group = (name: string, fields: Bare[]): Field[] => fields.map((field) => ({ ...field, group: name }));
const plain = (values: string[]): Option[] => values.map((value) => ({ value, text: value }));
const fonts = () => plain([...new Set([...textFonts, ...LOOKS.flatMap((look) => look.fonts), ...FONTS.map(({ name }) => name)])].sort());
const color = (key: string, name: string, under?: string): Bare => ({ key, name, kind: 'color', under, empty: '#000000' });
const px = (key: string, name: string, under?: string, unit = 'px'): Bare => ({ key, name, kind: 'number', unit, under, empty: 0 });

function font(field: string, custom = `custom${field[0].toUpperCase()}${field.slice(1)}`): Bare {
    return { key: field, name: 'Font', kind: 'select', options: fonts, also: (name) => {
        if (FONTS.some((one) => one.name === name) || LOOKS.some((look) => look.fonts.includes(name))) useFonts([name]);
        return { [custom]: false };
    } };
}
const text = (field: string, name: string, size = `${field}TextSize`) => group(name, [
    font(field), px(size, 'Size', undefined, '%'), { key: `${field}Align`, name: 'Stands', kind: 'select', options: () => plain(['left', 'center', 'right', 'justify']) }, color(`${field}Color`, 'Color'),
    ...(field.endsWith('Text') && field !== 'scoreText' ? [{ ...px(`${field}Indent`, 'Indent', undefined, 'em'), min: 0, when: (it: Item) => canIndent(it[`${field}Align`]), help: 'Every paragraph begins further in, as in a book.' }] : []),
]);
const border = (prefix: string): Bare[] => [
    { key: `${prefix}BorderIsOn`, name: 'Border' }, { key: `${prefix}BorderStyle`, name: 'Line', kind: 'select', options: () => plain(borderStyles), under: `${prefix}BorderIsOn` },
    px(`${prefix}BorderWidth`, 'Width', `${prefix}BorderIsOn`), color(`${prefix}BorderColor`, 'Color', `${prefix}BorderIsOn`),
];
const corners = (prefix: string, overflow = `${prefix}OverflowIsOn`): Bare[] => [
    ...([['TopLeft', 'Corner top left'], ['TopRight', 'top right'], ['BottomRight', 'bottom right'], ['BottomLeft', 'bottom left']].map(([key, name]) => px(`${prefix}BorderRadius${key}`, name, undefined, ''))),
    { key: `${prefix}BorderRadiusIsPixels`, name: 'Corners in pixels, not in percent' }, { key: overflow, name: 'Cut off what sticks out' },
];
const box = (prefix: string): Bare[] => [
    ...border(prefix), ...corners(prefix),
    { key: `${prefix}DropShadowIsOn`, name: 'Shadow' }, color(`${prefix}DropShadowColor`, 'Color', `${prefix}DropShadowIsOn`), px(`${prefix}DropShadowBlur`, 'Soft', `${prefix}DropShadowIsOn`),
    px(`${prefix}DropShadowH`, 'To the right', `${prefix}DropShadowIsOn`), px(`${prefix}DropShadowV`, 'Down', `${prefix}DropShadowIsOn`),
    { key: `${prefix}UseBoxShadowIsOn`, name: 'Of the box, not of what is drawn in it', under: `${prefix}DropShadowIsOn` }, px(`${prefix}DropShadowSpread`, 'Larger', `${prefix}UseBoxShadowIsOn`),
];
const frame = (prefix: string): Bare[] => {
    const image = `${prefix}BorderImage`;
    return [{ key: image, name: 'Border of a picture', kind: 'picture' }, { key: `${image}Repeat`, name: 'Its sides', kind: 'select', options: () => plain(borderImageRepeat), under: image }, px(`${image}Width`, 'Width', image),
        ...['Top', 'Bottom', 'Left', 'Right'].map((side) => px(`${image}Slice${side}`, `Cut ${side.toLowerCase()}`, image))];
};
const GRADIENT = 'As in CSS: to left, blue, red';
const picture = (prefix: string, name: string) => group(name, [
    px(`${prefix}ImageWidth`, 'Width', undefined, '%'), px(`${prefix}ImageMarginTop`, 'Above', undefined, '%'), px(`${prefix}ImageMarginBottom`, 'Below', undefined, '%'),
    { ...px(`${prefix}ImageBoxWidth`, 'Room beside the text', undefined, '%'), help: 'For pictures at the left or right.' },
    ...border(`${prefix}Img`), ...corners(`${prefix}Img`),
    { key: `${prefix}ImgObjectFillIsOn`, name: 'All of one height', also: (on) => ({ [`${prefix}ImgObjectFillStyle`]: on ? 'none' : '', ...(on ? {} : { [`${prefix}ImgObjectFillHeight`]: 0 }) }) },
    { key: `${prefix}ImgObjectFillStyle`, name: 'Picture', kind: 'select', under: `${prefix}ImgObjectFillIsOn`, options: () => [{ value: 'cover', text: 'fills it, cut' }, { value: 'contain', text: 'whole, with room' }, { value: 'fill', text: 'stretched' }, { value: 'scale-down', text: 'whole, never larger' }, { value: 'none', text: 'as it is' }] },
    { ...px(`${prefix}ImgObjectFillHeight`, 'Height', `${prefix}ImgObjectFillIsOn`), help: '0: each row says its own.' },
]);
/** `prefix`: of the image; `is`: of its switches. */
const behind = (on: string | undefined, tone: string, image: string, is: string): Bare[] => [
    ...(on ? [{ key: on, name: 'Color', also: (isOn: boolean): Record<string, unknown> => (isOn ? {} : { [`${is}Overlay`]: false }) }] : []), color(tone, on ? 'Which' : 'Color', on),
    { key: image, name: 'Picture', kind: 'picture' }, { key: `${is}Overlay`, name: 'The color lies over it', under: image, when: (it) => !on || it[on] },
    { key: `${is}Repeat`, name: 'Again and again', under: image, also: (isOn) => (isOn ? { [`${is}FitIn`]: false } : {}) }, { key: `${is}FitIn`, name: 'As large as the place', under: image, also: (isOn) => (isOn ? { [`${is}Repeat`]: false } : {}) },
];
const effect = (key: string, name: string, unit = '%'): Bare[] => [{ key: `${key}IsOn`, name }, px(key, 'How much', `${key}IsOn`, unit)];
const changes = (of: string): Bare[] => [
    { key: `${of}FilterVisibleIsOn`, name: 'Not there at all' },
    ...effect(`${of}FilterOpac`, 'Seen through'), ...effect(`${of}FilterGray`, 'Grey'), ...effect(`${of}FilterBright`, 'Bright'), ...effect(`${of}FilterCont`, 'Contrast'), ...effect(`${of}FilterSatur`, 'Strong colors'),
    ...effect(`${of}FilterBlur`, 'Blurred', 'px'), ...effect(`${of}FilterHue`, 'Other hues', '°'), ...effect(`${of}FilterInvert`, 'Inverted'), ...effect(`${of}FilterSepia`, 'Brown'),
];
const recolored = (of: string): Bare[] => ([['Bg', 'Bg', 'Fill'], ['Border', 'Border', 'Border'], ['ImgBorder', 'ImgBorder', 'Border of the picture'], ['CTitle', 'CTitle', 'Title'], ['CText', 'CText', 'Text'], ['ScoreText', 'SText', 'Prices and requirements'],
    ['ATitle', 'ATitle', 'Titles of parts'], ['AText', 'AText', 'Texts of parts']] as const).flatMap(([on, key, name]) => [{ key: `${of}${on}ColorIsOn`, name: `${name}: another color` }, color(`${of}Filter${key}Color`, 'Color', `${of}${on}ColorIsOn`)]);

export const DETAIL: Field[] = [
    ...group('Cards', [
        px('objectMargin', 'Between cards'), px('objectTextPadding', 'Inside'), { key: 'objectHeight', name: 'All cards of a row equally high' }, { key: 'titlePaddingIsOn', name: 'Room beside the title, too' }, { key: 'removeSpaceAddonIsOn', name: 'No room under the last part' },
        ...box('object'), { key: 'objectGradientIsOn', name: 'Gradient' }, { key: 'objectGradient', name: 'Usual', kind: 'text', under: 'objectGradientIsOn', help: GRADIENT }, { key: 'objectGradientOnSelect', name: 'Taken', kind: 'text', under: 'objectGradientIsOn' },
        { key: 'objectGradientOnReq', name: 'Locked', kind: 'text', under: 'objectGradientIsOn' }, ...frame('object'),
    ]),
    ...picture('object', 'Pictures of cards'),
    ...group('Behind cards', behind('objectBgColorIsOn', 'objectBgColor', 'objectBackgroundImage', 'isObjectBackground')),
    ...group('Rows', [
        px('rowBodyMarginSides', 'At the sides', undefined, '%'), px('rowBodyMarginTop', 'Above'), px('rowBodyMarginBottom', 'Below'), px('rowMargin', 'Sides of the text', undefined, '%'), px('rowHeaderMarginBottom', 'From text to cards'),
        px('rowTextPaddingY', 'In the text, sides'), px('rowTextPaddingX', 'In the text, above'), px('rowButtonYPadding', 'Button, width'), px('rowButtonXPadding', 'Button, height'),
        ...box('row'), { key: 'rowGradientIsOn', name: 'Gradient' }, { key: 'rowGradient', name: 'Colors', kind: 'text', under: 'rowGradientIsOn', help: GRADIENT }, ...frame('row'),
    ]),
    ...picture('row', 'Pictures of rows'),
    ...group('Behind rows', behind('rowBgColorIsOn', 'rowBgColor', 'rowBackgroundImage', 'isRowBackground')),
    ...group('Behind the page', behind('bgColorIsOn', 'backgroundColor', 'backgroundImage', 'isBackground')),
    ...text('rowTitle', 'Titles of rows'), ...text('rowText', 'Texts of rows', 'rowTextTextSize'), ...text('objectTitle', 'Titles of cards'), ...text('objectText', 'Texts of cards', 'objectTextTextSize'),
    ...text('scoreText', 'Prices and requirements', 'scoreTextSize'), ...text('addonTitle', 'Titles of parts'), ...text('addonText', 'Texts of parts', 'addonTextTextSize'),
    ...group('Taken cards', [...recolored('sel'), ...changes('sel')]), ...group('Locked cards', [...recolored('req'), ...changes('req')]), ...group('Cards not taken', changes('unsel')),
    ...group('Parts of cards', [
        { key: 'useAddonDesign', name: 'Another look than cards' },
        ...([px('addonMargin', 'Between parts'), px('addonTextPadding', 'Inside'), ...box('addon'), { key: 'addonGradientIsOn', name: 'Gradient' }, { key: 'addonGradient', name: 'Usual', kind: 'text', under: 'addonGradientIsOn', help: GRADIENT },
            { key: 'addonGradientOnSelect', name: 'Taken', kind: 'text', under: 'addonGradientIsOn' }, { key: 'addonGradientOnReq', name: 'Locked', kind: 'text', under: 'addonGradientIsOn' },
            { key: 'addonBgColorIsOn', name: 'Color behind', also: (on) => (on ? {} : { isAddonBackgroundOverlay: false }) }, color('addonBgColor', 'Which', 'addonBgColorIsOn'),
            { key: 'useAddonBackgroundImage', name: 'Picture behind', also: (on) => (on ? {} : { isAddonBackgroundOverlay: false, isAddonBackgroundRepeat: false, isAddonBackgroundFitIn: false, addonBackgroundImage: '' }) },
            { key: 'addonBackgroundImage', name: 'Picture', kind: 'picture', under: 'useAddonBackgroundImage' }, { key: 'isAddonBackgroundOverlay', name: 'The color lies over it', under: 'useAddonBackgroundImage', when: (it) => it.addonBgColorIsOn },
            { key: 'isAddonBackgroundRepeat', name: 'Again and again', under: 'useAddonBackgroundImage', also: (on) => (on ? { isAddonBackgroundFitIn: false } : {}) }, { key: 'isAddonBackgroundFitIn', name: 'As large as the place', under: 'useAddonBackgroundImage', also: (on) => (on ? { isAddonBackgroundRepeat: false } : {}) },
            ...frame('addon')] as Bare[]).map((field) => ({ ...field, under: field.under ?? 'useAddonDesign' })),
    ]),
    ...[{ key: 'useAddonImage', name: 'Another look than on cards', group: 'Pictures of parts' }, ...picture('addon', 'Pictures of parts').map((field) => ({ ...field, under: field.under ?? 'useAddonImage' }))],
    ...group('Counter of cards', [
        { key: 'multiChoiceCounterPosition', name: 'Stands under', kind: 'select', empty: 0, options: () => ['the title', 'the prices', 'the requirements', 'the text', 'the parts'].map((name, value) => ({ value, text: name })) },
        px('multiChoiceCounterSize', 'Size of − and +', undefined, '%'), font('multiChoiceTextFont', 'customMultiTextFont'), px('multiChoiceTextSize', 'Size of the number', undefined, '%'),
    ]),
    ...group('Point bar', [
        color('barTextColor', 'Text'), color('barPointPos', 'Number'), color('barPointNeg', 'Below 0'), color('barIconColor', 'Icons'), font('barTextFont', 'customBarTextFont'), px('barTextSize', 'Size'), px('barTextPadding', 'Room in the text'), px('barTextMargin', 'Between texts'),
        px('barPadding', 'Room in the bar'), px('barMargin', 'Around the bar'), ...behind(undefined, 'barBackgroundColor', 'barBackgroundImage', 'isBarBg'),
    ]),
    ...group('Backpack', [
        { key: 'useBackpackDesign', name: 'Another look than the page' }, color('backpackBgColor', 'Color', 'useBackpackDesign'), { key: 'backpackBgImage', name: 'Picture', kind: 'picture', under: 'useBackpackDesign' },
        { key: 'isBackpackBgRepeat', name: 'Again and again', under: 'backpackBgImage', also: (on) => (on ? { isBackpackBgFitIn: false } : {}) }, { key: 'isBackpackBgFitIn', name: 'As large as the place', under: 'backpackBgImage', also: (on) => (on ? { isBackpackBgRepeat: false } : {}) },
        px('backPackWidth', 'Width'),
    ]),
];
/** What belongs to the thing that was clicked, for its "All settings". */
export const DETAIL_OF: Record<string, string[]> = {
    page: ['Behind the page', 'Rows', 'Behind rows'], head: ['Rows', 'Behind rows'], rowTitle: ['Titles of rows'], rowText: ['Texts of rows'], rowImage: ['Pictures of rows'], card: ['Cards', 'Behind cards'], title: ['Titles of cards'], text: ['Texts of cards'],
    price: ['Prices and requirements'], image: ['Pictures of cards'], addonTitle: ['Titles of parts', 'Parts of cards'], addonText: ['Texts of parts', 'Parts of cards'], bar: ['Point bar'], sel: ['Taken cards'], req: ['Locked cards'],
};
