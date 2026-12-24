// Styles of the page around the rows: the same in the viewer and on the editor's canvas.
import { app } from '../store/state/app.svelte';
import { hexToRgba } from '../store/styling/styling';
import type { Row } from '../store/types';

export const pointBarIsOn = () => app.pointTypes.length > 0 || app.backpack.length > 0 || !!app.importedChoicesIsOpen;

export function pageStyle(isBarAtTop = false) {
    const s = app.styling;
    return [
        s.backgroundImage && `background-image: url('${s.backgroundImage}');`,
        `background-color: ${hexToRgba(s.backgroundColor)};`,
        s.isBackgroundRepeat ? 'background-repeat: repeat;' : s.isBackgroundFitIn ? 'background-size: 100% 100%;' : 'background-size: cover;',
        pointBarIsOn() && `padding-${isBarAtTop ? 'top' : 'bottom'}: var(--bar-height, 56px);`,
        app.useVW && 'font-size: 0.835vw;',
    ].filter(Boolean).join(' ');
}

/** The curtain of "fade transition". */
export function fadeStyle() {
    const on = app.fadeTransitionIsOn;
    return `opacity: ${on ? 1 : 0}; transition: opacity ${app.fadeTransitionTime}s ease-out; background-color: ${hexToRgba(app.fadeTransitionColor)}; pointer-events: ${on ? 'auto' : 'none'}; cursor: ${on ? 'none' : 'auto'};`;
}

export function rowWidthClass(row: Row, width: number) {
    return row.width && (width > 1280 || app.enableHalfRow) ? 'col-6' : 'col-12';
}
