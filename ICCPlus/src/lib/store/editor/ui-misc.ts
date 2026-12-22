import { currentComponent } from '$core/store/state/app.svelte';
import { imgDialog, snackbarVariables } from '$core/store/state/ui.svelte';
import type { Addon, Choice, MenuVariables, Row } from '$core/store/types';
import { tick } from 'svelte';
import { useAltMenu, menuVariables } from './state.svelte';

export function setShortcut(e: KeyboardEvent) {
    if (e.altKey) {
        switch (e.key) {
            case '1':
                currentComponent.value = 'appCyoaCreator';
                document.body.classList.remove('mdc-dialog-scroll-lock');
                break;
            case '2':
                currentComponent.value = 'appCyoaViewer';
                document.body.classList.remove('mdc-dialog-scroll-lock');
                break;
            case '3':
                currentComponent.value = 'appInformation';
                document.body.classList.remove('mdc-dialog-scroll-lock');
                break;
        }
    }
}
export function showSnack(text: string) {
    snackbarVariables.labelText = text;
    snackbarVariables.isOpen = true;
}
export function getDate(time: string) {
    const userLocale = navigator.language;
    const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const updated = new Date(time);
    const formatDate = new Intl.DateTimeFormat(userLocale, {
        timeZone: userTimeZone,
        dateStyle: 'medium'
    }).format(updated);

    return formatDate;
}
export function rgbToHex(rgb?: string): string | null {
    if (!rgb) return null;
    if (/^#([0-9a-f]{3}){1,2}$/i.test(rgb)) {
        return rgb.toLowerCase();
    }
    const result = rgb.match(/\d+/g);
    if (!result || result.length < 3) return null;

    const [r, g, b] = result.map(Number);
    return "#" + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}
export function toggleAltMenu() {
    const altMenu = useAltMenu.value ? 'true' : 'false';
    localStorage.setItem('altMenu', altMenu);
}
/** Opens the upload dialog for an image field of a row, a choice or an addon. */
export function pickImage(data: Row | Choice | Addon, imgProp: string) {
    Object.assign(imgDialog, { currentDialog: 'appImageUpload', data, imgProp });
}
const NO_ACTIONS = { copy: () => {}, paste: () => {}, clear: () => {}, export: () => {} };
export function removeAnchor() {
    if (menuVariables.anchor) Object.assign(menuVariables, { isOpen: false, anchor: null, ...NO_ACTIONS });
}

/** Opens the clipboard menu at a toolbar button. Export and Import are there only for what has an `importType`. */
export function openMenu(e: MouseEvent, actions: Partial<MenuVariables>) {
    const target = e.currentTarget as HTMLElement;
    e.preventDefault();
    target.blur();
    removeAnchor();
    Object.assign(menuVariables, { importType: '', importNum: 0, parent: null, ...NO_ACTIONS, ...actions, anchor: target.parentElement });
    tick().then(() => { menuVariables.isOpen = true; });
}
