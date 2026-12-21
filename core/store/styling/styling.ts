import { type Row, type Choice, type Addon } from '../types';
import { app, objectDesignMap, globalReqMap, groupMap, rowDesignMap, currentTheme } from '../state/app.svelte';
import { filterStyling, textStyling, objectImageStyling, objectStyling, addonImageStyling, addonStyling, backgroundStyling, rowImageStyling, rowStyling } from '../state/styling-defaults';
import { checkActivated, checkRequirements } from '../engine/requirements';
import { isMediaSupport } from '../export/image';

export function getStyling(prop: string, row?: Row, choice?: Choice) {
    if (typeof choice !== 'undefined') {
        if (typeof choice.styling !== 'undefined' && choice.isPrivateStyling && choice[prop]) return choice.styling;
        if (typeof app.objectDesignGroups !== 'undefined') {
            if (choice.objectDesignGroups) {
                for (let i = 0; i < choice.objectDesignGroups.length; i++) {
                    const objectDesignGroup = objectDesignMap.get(choice.objectDesignGroups[i]);
                    if (typeof objectDesignGroup !== 'undefined') {
                        if (objectDesignGroup[prop]) {
                            const id = objectDesignGroup.activatedId;
                            const globalReq = globalReqMap.get(id);
                            if (id === '' || checkActivated(objectDesignGroup.activatedId)) {
                                return objectDesignGroup.styling;
                            } else if (typeof app.globalRequirements !== 'undefined' && typeof globalReq !== 'undefined') {
                                if (checkRequirements(globalReq.requireds)) return objectDesignGroup.styling;
                            }
                        }
                    }
                }
            }
            if (choice.groups) {
                for (let i = 0; i < choice.groups.length; i++) {
                    const group = groupMap.get(choice.groups[i]);
                    if (typeof group !== 'undefined') {
                        if (typeof group.designGroups !== 'undefined') {
                            for (let j = 0; j < group.designGroups.length; j++) {
                                const objectDesignGroup = objectDesignMap.get(group.designGroups[j]);
                                if (typeof objectDesignGroup !== 'undefined') {
                                    if (objectDesignGroup[prop]) {
                                        const id = objectDesignGroup.activatedId;
                                        const globalReq = globalReqMap.get(id);
                                        if (id === '' || checkActivated(objectDesignGroup.activatedId)) {
                                            return objectDesignGroup.styling;
                                        } else if (typeof app.globalRequirements !== 'undefined' && typeof globalReq !== 'undefined') {
                                            if (checkRequirements(globalReq.requireds)) return objectDesignGroup.styling;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (typeof row !== 'undefined') {
        if (typeof row.styling !== 'undefined' && row.isPrivateStyling && row[prop]) return row.styling;
        if (typeof app.rowDesignGroups !== 'undefined') {
            if (row.rowDesignGroups) {
                for (let i = 0; i < row.rowDesignGroups.length; i++) {
                    const rowDesignGroup = rowDesignMap.get(row.rowDesignGroups[i]);
                    if (typeof rowDesignGroup !== 'undefined') {
                        if (rowDesignGroup[prop]) {
                            const id = rowDesignGroup.activatedId;
                            const globalReq = globalReqMap.get(id);
                            if (id === '' || checkActivated(rowDesignGroup.activatedId)) {
                                return rowDesignGroup.styling;
                            } else if (typeof app.globalRequirements !== 'undefined' && typeof globalReq !== 'undefined') {
                                if (checkRequirements(globalReq.requireds)) return rowDesignGroup.styling;
                            }
                        }
                    }
                }
            }
            if (row.groups) {
                for (let i = 0; i < row.groups.length; i++) {
                    const group = groupMap.get(row.groups[i]);
                    if (typeof group !== 'undefined') {
                        if (typeof group.designGroups !== 'undefined') {
                            for (let j = 0; j < group.designGroups.length; j++) {
                                const rowDesignGroup = rowDesignMap.get(group.designGroups[j]);
                                if (typeof rowDesignGroup !== 'undefined') {
                                    if (rowDesignGroup[prop]) {
                                        const id = rowDesignGroup.activatedId;
                                        const globalReq = globalReqMap.get(id);
                                        if (id === '' || checkActivated(rowDesignGroup.activatedId)) {
                                            return rowDesignGroup.styling;
                                        } else if (typeof app.globalRequirements !== 'undefined' && typeof globalReq !== 'undefined') {
                                            if (checkRequirements(globalReq.requireds)) return rowDesignGroup.styling;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    return app.styling;
}
export function initStyling(styling: any, oldVersion: boolean, isMain = false) {
    if (typeof styling !== 'undefined') {
        if (oldVersion) {
            const keysToMultiply = ['addonBorderRadiusTopLeft', 'addonBorderRadiusTopRight', 'addonBorderRadiusBottomLeft', 'addonBorderRadiusBottomRight', 'addonImgBorderRadiusTopLeft', 'addonImgBorderRadiusTopRight', 'addonImgBorderRadiusBottomLeft', 'addonImgBorderRadiusBottomRight', 'objectBorderRadiusTopLeft', 'objectBorderRadiusTopRight', 'objectBorderRadiusBottomLeft', 'objectBorderRadiusBottomRight', 'objectImgBorderRadiusTopLeft', 'objectImgBorderRadiusTopRight', 'objectImgBorderRadiusBottomLeft', 'objectImgBorderRadiusBottomRight', 'rowBorderRadiusTopLeft', 'rowBorderRadiusTopRight', 'rowBorderRadiusBottomLeft', 'rowBorderRadiusBottomRight', 'rowImgBorderRadiusTopLeft', 'rowImgBorderRadiusTopRight', 'rowImgBorderRadiusBottomLeft', 'rowImgBorderRadiusBottomRight']
            
            for (let i = 0; i < keysToMultiply.length; i++) {
                const key = keysToMultiply[i];

                if (typeof styling[key] !== 'undefined') {
                    styling[key] = styling[key] * 10;
                }
            }
        }
        
        const keysToChange = ['selFilterBgColor', 'selFilterBorderColor', 'selFilterCTitleColor', 'selFilterCTextColor', 'selFilterATitleColor', 'selFilterATextColor', 'selFilterSTextColor', 'reqFilterBgColor', 'reqFilterBorderColor', 'reqFilterCTitleColor', 'reqFilterCTextColor', 'reqFilterATitleColor', 'reqFilterATextColor', 'reqFilterSTextColor', 'rowTitleColor', 'rowTextColor', 'objectTitleColor', 'objectTextColor', 'addonTitleColor', 'addonTextColor', 'scoreTextColor', 'objectImgBorderColor', 'rowImgBorderColor', 'addonImgBorderColor', 'backgroundColor', 'rowBgColor', 'objectBgColor', 'objectDropShadowColor', 'objectBorderColor', 'rowDropShadowColor', 'rowBorderColor', 'addonDropShadowColor', 'addonBorderColor', 'addonBgColor', 'barTextColor', 'barIconColor', 'barBackgroundColor', 'backpackBgColor', 'barPointNeg', 'barPointPos'];

        for (let i = 0; i < keysToChange.length; i++) {
            const key = keysToChange[i];

            if (typeof styling[key] === 'object') {
                styling[key] = styling[key].hexa;
            }
        }

        if (isMain) {
            if (typeof styling.customMultiTextFont === 'undefined') styling.customMultiTextFont = false;
            if (typeof styling.multiChoiceCounterPosition === 'undefined') styling.multiChoiceCounterPosition = 0;
            if (typeof styling.multiChoiceCounterSize === 'undefined') styling.multiChoiceCounterSize = 170;
            if (typeof styling.multiChoiceTextFont === 'undefined') styling.multiChoiceTextFont = 'Times New Roman';
            if (typeof styling.multiChoiceTextSize === 'undefined') styling.multiChoiceTextSize = 100;
        }
    }
}
export function initFilterStyling(data: any) {
    if (data.isPrivateStyling && data.privateFilterIsOn && typeof data.styling !== 'undefined') {
        if (typeof data.styling.unselFilterBlurIsOn === 'undefined') data.styling.unselFilterBlurIsOn = false;
        if (typeof data.styling.unselFilterBlur === 'undefined') data.styling.unselFilterBlur = 0;
        if (typeof data.styling.unselFilterBrightIsOn === 'undefined') data.styling.unselFilterBrightIsOn = false;
        if (typeof data.styling.unselFilterBright === 'undefined') data.styling.unselFilterBright = 100;
        if (typeof data.styling.unselFilterCont === 'undefined') data.styling.unselFilterCont = 100;
        if (typeof data.styling.unselFilterGrayIsOn === 'undefined') data.styling.unselFilterGrayIsOn = false;
        if (typeof data.styling.unselFilterGray === 'undefined') data.styling.unselFilterGray = 0;
        if (typeof data.styling.unselFilterHueIsOn === 'undefined') data.styling.unselFilterHueIsOn = false;
        if (typeof data.styling.unselFilterHue === 'undefined') data.styling.unselFilterHue = 0;
        if (typeof data.styling.unselFilterInvertIsOn === 'undefined') data.styling.unselFilterInvertIsOn = false;
        if (typeof data.styling.unselFilterInvert === 'undefined') data.styling.unselFilterInvert = 0;
        if (typeof data.styling.unselFilterOpacIsOn === 'undefined') data.styling.unselFilterOpacIsOn = false;
        if (typeof data.styling.unselFilterOpac === 'undefined') data.styling.unselFilterOpac = 100;
        if (typeof data.styling.unselFilterSaturIsOn === 'undefined') data.styling.unselFilterSaturIsOn = false;
        if (typeof data.styling.unselFilterSatur === 'undefined') data.styling.unselFilterSatur = 0;
        if (typeof data.styling.unselFilterSepiaIsOn === 'undefined') data.styling.unselFilterSepiaIsOn = false;
        if (typeof data.styling.unselFilterSepia === 'undefined') data.styling.unselFilterSepia = 0;
    }
}
export function initPrivateStyling(data: any, isRow: boolean) {
    if (data.isPrivateStyling && typeof data.privateFilterIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(filterStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateFilterIsOn = true;
                    break;
                } else {
                    data.privateFilterIsOn = false;
                }
            }
        }
    }

    if (data.isPrivateStyling && typeof data.privateTextIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(textStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateTextIsOn = true;
                    break;
                } else {
                    data.privateTextIsOn = false;
                }
            }
        }
    }

    if (data.isPrivateStyling && typeof data.privateObjectImageIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(objectImageStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateObjectImageIsOn = true;
                    break;
                } else {
                    data.privateObjectImageIsOn = false;
                }
            }
        }
    }

    if (data.isPrivateStyling && typeof data.privateObjectIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(objectStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateObjectIsOn = true;
                    break;
                } else {
                    data.privateObjectIsOn = false;
                }
            }
        }
    }

    if (data.isPrivateStyling && typeof data.privateAddonImageIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(addonImageStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateAddonImageIsOn = true;
                    break;
                } else {
                    data.privateAddonImageIsOn = false;
                }
            }
        }
    }

    if (data.isPrivateStyling && typeof data.privateAddonIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(addonStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateAddonIsOn = true;
                    break;
                } else {
                    data.privateAddonIsOn = false;
                }
            }
        }
    }

    if (data.isPrivateStyling && typeof data.privateBackgroundIsOn === 'undefined') {
        if (typeof data.styling !== 'undefined') {
            const keys = Object.keys(backgroundStyling);
            for (let i = 0; i < keys.length; i++) {
                const key = keys[i];
                if (data.styling.hasOwnProperty(key)) {
                    data.privateBackgroundIsOn = true;
                    break;
                } else {
                    data.privateBackgroundIsOn = false;
                }
            }
        }
    }

    if (isRow) {
        if (data.isPrivateStyling && typeof data.privateRowImageIsOn === 'undefined') {
            if (typeof data.styling !== 'undefined') {
                const keys = Object.keys(rowImageStyling);
                for (let i = 0; i < keys.length; i++) {
                    const key = keys[i];
                    if (data.styling.hasOwnProperty(key)) {
                        data.privateRowImageIsOn = true;
                        break;
                    } else {
                        data.privateRowImageIsOn = false;
                    }
                }
            }
        }

        if (data.isPrivateStyling && typeof data.privateRowIsOn === 'undefined') {
            if (typeof data.styling !== 'undefined') {
                const keys = Object.keys(rowStyling);
                for (let i = 0; i < keys.length; i++) {
                    const key = keys[i];
                    if (data.styling.hasOwnProperty(key)) {
                        data.privateRowIsOn = true;
                        break;
                    } else {
                        data.privateRowIsOn = false;
                    }
                }
            }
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
    const t = localStorage.getItem('theme') as string;
    currentTheme.value = t === 'dark' ? 'light' : 'dark';
    let themeDarkLink: HTMLLinkElement | null = document.head.querySelector('#theme-dark');
    let themeLightLink: HTMLLinkElement | null = document.head.querySelector('#theme-light');
    let isSupport = isMediaSupport();

    if (currentTheme.value === 'dark') {
        if (isSupport) {
            if (themeDarkLink) {
                themeDarkLink.media = 'screen and (prefers-color-scheme: light)';
            }
            if (themeLightLink) {
                themeLightLink.media = 'screen and (prefers-color-scheme: dark)';
            }
        } else {
            if (themeDarkLink) {
                themeDarkLink.media = 'all';
            }
            if (themeLightLink) {
                themeLightLink.media = 'not all';
            }
        }
    } else {
        if (isSupport) {
            if (themeDarkLink) {
                themeDarkLink.media = 'screen and (prefers-color-scheme: dark)';
            }
            if (themeLightLink) {
                themeLightLink.media = 'screen and (prefers-color-scheme: light)';
            }
        } else {
            if (themeDarkLink) {
                themeDarkLink.media = 'not all';
            }
            if (themeLightLink) {
                themeLightLink.media = 'all';
            }
        }
    }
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
