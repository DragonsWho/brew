import { type SvelteVirtualizer } from '@tanstack/svelte-virtual';
import { currentComponent } from '$core/store/state/app.svelte';
import { snackbarVariables } from '$core/store/state/ui.svelte';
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
export function scrollToLastRow(virtualizer: SvelteVirtualizer<HTMLDivElement, Element>
, virtualListEl: HTMLDivElement, lastIndex: number) {
    let retryCount = 0;
    virtualListEl.scrollTo({ top: virtualListEl.scrollHeight, behavior: 'smooth' });

    function tryScroll() {
        const virtualItem = virtualizer.getVirtualItems().find(item => item.index === lastIndex);
        if (virtualItem) {
            virtualizer.scrollToIndex(lastIndex, { align: 'end', behavior: 'smooth' });
        } else {
            if (retryCount < 10) {
                retryCount++;
                requestAnimationFrame(tryScroll);
            }
        }
    }

    tryScroll();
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
export function removeAnchor() {
    if (menuVariables.anchor) {
        menuVariables.isOpen = false;
        menuVariables.copy = () => {};
        menuVariables.paste = () => {};
        menuVariables.clear = () => {};
        menuVariables.export = () => {};
        menuVariables.anchor = null;
    }
}
