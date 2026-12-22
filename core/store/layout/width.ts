import { type Row, type Choice, type Addon } from '../types';

export function objectWidthToNum(str: string) {
    switch(str) {
        case 'col-sm-6':
        case 'col-sm-5': return 2
        case 'col-md-4': return 3
        case 'col-md-3': return 4
        case 'w-20': return 5
        case 'col-lg-2': return 6
        case 'w-14': return 7
        case 'w-12': return 8
        case 'w-11': return 9
        case 'w-10': return 10
        case 'w-9': return 11
        case 'col-xl-1': return 12
        default: return 1
    }
}
export function widthToNum(str: string) {
    switch(str) {
        case 'col-xl-1': return 1/12;
        case 'w-9': return 1/11;
        case 'w-10': return 1/10;
        case 'w-11': return 1/9;
        case 'w-12': return 1/8;
        case 'w-14': return 1/7;
        case 'col-lg-2': return 1/6;
        case 'w-20': return 1/5;
        case 'col-md-3': return 1/4;
        case 'col-md-4': return 1/3;
        case 'col-sm-5': return 5/12;
        case 'col-sm-6': return 1/2;
        case 'col-sm-7': return 7/12;
        case 'col-sm-8': return 8/12;
        case 'col-sm-9': return 9/12;
        case 'col-sm-10': return 10/12;
        case 'col-sm-11': return 11/12;
        case 'col-12': return 1;
        default: return 1;
    }
}
export function fixedWidth(str: string) {
    switch(str) {
        case 'col-xl-1': return 'col-1';
        case 'col-lg-2': return 'col-2';
        case 'col-md-3': return 'col-3';
        case 'col-md-4': return 'col-4';
        case 'col-sm-5': return 'col-5';
        case 'col-sm-6': return 'col-6';
        case 'col-sm-7': return 'col-7';
        case 'col-sm-8': return 'col-8';
        case 'col-sm-9': return 'col-9';
        case 'col-sm-10': return 'col-10';
        case 'col-sm-11': return 'col-11';
        default: return str;
    }
}
export function applyWidth(target: Row | Choice | Addon, id: string, width: string) {
    const key = target.isSelectable ? 'addonWidth' : 'objectWidth';

    if (typeof target.widthStack === 'undefined') {
        target.widthStack = [];
        target.defaultWidth = typeof target[key] !== 'undefined' ? target[key] : 'col-md-3';
    }
    target.widthStack.push({ id: id, data: width });
    target[key] = width;
}
export function revertWidth(target: Row | Choice | Addon, id: string) {
    const key = target.isSelectable ? 'addonWidth' : 'objectWidth';
    if (typeof target.widthStack !== 'undefined') {
        const idx = target.widthStack.findIndex((item: { id: string }) => item.id === id);
        if (idx !== -1) target.widthStack.splice(idx, 1);

        const leng = target.widthStack.length;
        if (leng > 0) {
            target[key] = target.widthStack[leng - 1].data;
        } else {
            target[key] = typeof target.defaultWidth !== 'undefined' ? target.defaultWidth : 'col-md-3';
            delete target.widthStack;
            delete target.defaultWidth;
        }
    }
}
/** "Clear selected": back to the author's width, whoever has changed it. */
export function resetWidth(target: Row | Choice | Addon) {
    if (target.defaultWidth !== undefined) target[target.isSelectable ? 'addonWidth' : 'objectWidth'] = target.defaultWidth;
    delete target.widthStack;
    delete target.defaultWidth;
}
