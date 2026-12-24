import type { Addon, Choice, Row, Styling } from '../types';
import { app, objectDesignMap, globalReqMap, groupMap, rowDesignMap, currentTheme } from '../state/app.svelte';
import { filterStyling, textStyling, objectImageStyling, objectStyling, addonImageStyling, addonStyling, backgroundStyling, rowImageStyling, rowStyling } from '../state/styling-defaults';
import { checkActivated, checkRequirements } from '../engine/requirements';
import { isMediaSupport } from '../export/image';

type DesignMap = typeof objectDesignMap | typeof rowDesignMap;

/** Styling of the first of these design groups that covers `prop` and whose condition holds: an id or a global requirement. */
function designOf(ids: string[] | undefined, prop: string, designs: DesignMap) {
    if (!ids) return undefined;
    for (const id of ids) {
        const design = designs.get(id);
        if (!design?.[prop]) continue;
        const when = design.activatedId;
        const globalReq = globalReqMap.get(when);
        if (when === '' || checkActivated(when) || (globalReq && checkRequirements(globalReq.requireds))) return design.styling;
    }
}

/** Its own design, then its design groups, then those of the groups it is in. */
function stylingOf(item: Row | Choice, prop: string, ids: string[] | undefined, designs: DesignMap) {
    if (item.styling && item.isPrivateStyling && item[prop]) return item.styling;
    if (designs.size === 0) return undefined;

    const own = designOf(ids, prop, designs);
    if (own || !item.groups) return own;
    for (const id of item.groups) {
        const styling = designOf(groupMap.get(id)?.designGroups, prop, designs);
        if (styling) return styling;
    }
}

/** The design that sets this part (`privateTextIsOn`, `privateFilterIsOn`, …) of a choice: the choice's, its row's or the project's. */
export function getStyling(prop: string, row?: Row, choice?: Choice): Styling {
    return (choice && stylingOf(choice, prop, choice.objectDesignGroups, objectDesignMap))
        ?? (row && stylingOf(row, prop, row.rowDesignGroups, rowDesignMap))
        ?? app.styling;
}
const CORNERS = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'];
const RADII = ['addon', 'addonImg', 'object', 'objectImg', 'row', 'rowImg'].flatMap((kind) => CORNERS.map((corner) => `${kind}BorderRadius${corner}`));
// Colors that old editors kept as an object of the color picker.
const COLORS = [
    ...['sel', 'req'].flatMap((look) => ['Bg', 'Border', 'CTitle', 'CText', 'ATitle', 'AText', 'SText'].map((what) => `${look}Filter${what}Color`)),
    ...['rowTitle', 'rowText', 'objectTitle', 'objectText', 'addonTitle', 'addonText', 'scoreText', 'objectImgBorder', 'rowImgBorder', 'addonImgBorder',
        'background', 'rowBg', 'objectBg', 'objectDropShadow', 'objectBorder', 'rowDropShadow', 'rowBorder', 'addonDropShadow', 'addonBorder', 'addonBg',
        'barText', 'barIcon', 'barBackground', 'backpackBg'].map((what) => `${what}Color`),
    'barPointNeg', 'barPointPos',
];

export function initStyling(styling: any, oldVersion: boolean, isMain = false) {
    if (!styling) return;
    if (oldVersion) {
        for (const key of RADII) if (styling[key] !== undefined) styling[key] *= 10;
    }
    for (const key of COLORS) if (typeof styling[key] === 'object') styling[key] = styling[key]?.hexa;
    if (isMain) {
        styling.customMultiTextFont ??= false;
        styling.multiChoiceCounterPosition ??= 0;
        styling.multiChoiceCounterSize ??= 170;
        styling.multiChoiceTextFont ??= 'Times New Roman';
        styling.multiChoiceTextSize ??= 100;
    }
}
/** Filters of choices that are not selected came later than the others: designs without them get neutral values. */
export function initFilterStyling(data: any) {
    if (!data.isPrivateStyling || !data.privateFilterIsOn || !data.styling) return;
    for (const [key, value] of Object.entries(filterStyling)) {
        if (!key.startsWith('unselFilter') || key === 'unselFilterVisibleIsOn' || key === 'unselFilterContIsOn') continue;
        data.styling[key] ??= key === 'unselFilterSatur' ? 0 : value;
    }
}
const PARTS = {
    privateFilterIsOn: filterStyling,
    privateTextIsOn: textStyling,
    privateObjectImageIsOn: objectImageStyling,
    privateObjectIsOn: objectStyling,
    privateAddonImageIsOn: addonImageStyling,
    privateAddonIsOn: addonStyling,
    privateBackgroundIsOn: backgroundStyling,
};
const ROW_PARTS = { ...PARTS, privateRowImageIsOn: rowImageStyling, privateRowIsOn: rowStyling };

/** Old projects do not say which parts a private design covers: a part is on if any of its fields is there. */
export function initPrivateStyling(data: any, isRow: boolean) {
    if (data.isPrivateStyling && data.styling) {
        for (const [flag, fields] of Object.entries(isRow ? ROW_PARTS : PARTS)) {
            data[flag] ??= Object.keys(fields).some((key) => Object.hasOwn(data.styling, key));
        }
    }

    initFilterStyling(data);
    if (!data.isPrivateStyling && typeof data.styling !== 'undefined') {
        if (typeof data.styling.objectImgObjectFillHeight !== 'undefined') data.objectImgObjectFillHeight = data.styling.objectImgObjectFillHeight;
        delete data.styling;
    }
    if (data.isPrivateStyling && data.privateAddonIsOn && !data.styling.useAddonDesign) {
        data.styling.useAddonDesign = true;
    }
    if (data.isPrivateStyling && data.privateAddonImageIsOn && !data.styling.useAddonImage) {
        data.styling.useAddonImage = true;
    }
}
export function toggleTheme() {
    currentTheme.value = (localStorage.getItem('theme') ?? currentTheme.value) === 'dark' ? 'light' : 'dark';
    const isDark = currentTheme.value === 'dark';
    // Both sheets follow the system; the toggle swaps them. Without support for the query one of them is off.
    const media = (on: boolean) => isMediaSupport() ? `screen and (prefers-color-scheme: ${on ? 'light' : 'dark'})` : on ? 'all' : 'not all';
    const dark = document.head.querySelector<HTMLLinkElement>('#theme-dark');
    const light = document.head.querySelector<HTMLLinkElement>('#theme-light');

    if (dark) dark.media = media(isDark);
    if (light) light.media = media(!isDark);
    localStorage.setItem('theme', currentTheme.value);
}
export function applyTemplate(target: Row | Choice | Addon, id: string, template: number) {
    if (typeof target.templateStack === 'undefined') {
        target.templateStack = [];
        target.defaultTemplate = typeof target.template !== 'undefined' ? target.template : 1;
    }
    target.templateStack.push({ id: id, data: template });
    target.template = template;
}
export function revertTemplate(target: Row | Choice | Addon, id: string) {
    if (typeof target.templateStack !== 'undefined') {
        const idx = target.templateStack.findIndex(item => item.id === id);
        if (idx !== -1) target.templateStack.splice(idx, 1);

        const leng = target.templateStack.length;
        if (leng > 0) {
            target.template = target.templateStack[leng - 1].data;
        } else {
            target.template = typeof target.defaultTemplate !== 'undefined' ? target.defaultTemplate : 1;
            delete target.templateStack;
            delete target.defaultTemplate; // else "clear selected" later undoes the author's new template
        }
    }
}
/** "Clear selected": back to the author's template, whoever has changed it. */
export function resetTemplate(target: Row | Choice | Addon) {
    if (target.defaultTemplate !== undefined) target.template = target.defaultTemplate;
    delete target.templateStack;
    delete target.defaultTemplate;
}
export function applyCustomCSS(text: string) {
    let style = document.getElementById('customCSS');
    if (style) {
        if (text === '') {
            style.remove();
            app.customCSS = '';
        } else {
            style.textContent = text;
            app.customCSS = text;
        }
    } else {
       style = document.createElement('style');
       style.id = 'customCSS';
       style.textContent = text;
       app.customCSS = text;
       document.head.appendChild(style);
    }
}
const isSupport8DigitHex = CSS.supports('color', '#00000080');
export function hexToRgba(hex?: string) {
    if (typeof hex === 'undefined') return '';
    if (isSupport8DigitHex || !/^#([\da-f]{8})$/i.test(hex)) return hex;

    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const a = parseInt(hex.slice(7, 9), 16) / 255;
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}
export function closestByClassPrefix(el: HTMLElement, prefix: string, endpoint: string) {
    let current: HTMLElement | null = el;
    let isEnd = false;

    while (current) {
        for (const cls of current.classList) {
            if (cls.startsWith(prefix)) return true;
            if (cls.startsWith(endpoint)) isEnd = true;
        }
        if (isEnd) return false;
        current = current.parentElement;
    }

    return false;
}
