import { app } from '$core/store/state/app.svelte';
import { objectWidthToNum, fixedWidth } from '$core/store/layout/width';

// Responsive column class of a choice in the creator (was copied in AppRow, AppObject, EditObject).
// winWidth is passed in so the calling template stays reactive on $winWidth.
export function responsiveColClass(objectWidth: string, preserveWidth: boolean | undefined, winWidth: number) {
    const objectWidthNum = objectWidthToNum(objectWidth);
    const objectsPerRowNum = app.objectsPerRow === 'col-6' ? 2 : app.objectsPerRow === 'col-4' ? 3 : 4;
    if (winWidth > 1280 || preserveWidth) {
        return objectWidth;
    } else if (winWidth > app.smallerScreenPx) {
        if (app.objectsPerRow === 'default') return fixedWidth(objectWidth);
        switch(objectWidthNum) {
            case 1: return 'col-12';
            case 2: return 'col-6';
            case 3: return objectsPerRowNum > 2 ? 'col-4' : app.objectsPerRow;
            case 4: return objectsPerRowNum > 3 ? 'col-3' : app.objectsPerRow;
            default: return app.objectsPerRow;
        }
    } else if (winWidth > 480) {
        return objectWidthNum === 1 ? 'col-12' : 'col-6';
    } else {
        return 'col-12';
    }
}
