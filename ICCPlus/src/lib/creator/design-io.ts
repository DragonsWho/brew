// Shared import/export of design (styling) files and the private-design menu entries.
import { appVersion } from '$core/store/state/app.svelte';
import { getTimestamp } from '$core/store/text/labels';
import { initStyling } from '$core/store/styling/styling';
import { snackbarVariables } from '$core/store/state/ui.svelte';
import { StylingSchema } from '$core/store/format/schema';
import type { Styling } from '$core/store/types';

export type DesignDialog = 'appRowDesign' | 'appRowImage' | 'appChoiceDesign' | 'appChoiceImage' | 'appAddonDesign' | 'appAddonImage' | 'appFilter' | 'appBackground' | 'appText' | 'appMultiChoice';

// Row + choice design entries of the private-styling menu; choice-level dialogs use .slice(2).
export function privateDesignMenu(open: (dialog: DesignDialog) => void) {
    return [{
        action: () => { open('appRowDesign') },
        name: 'Manage Row Design',
        text: 'Here you can change the margin, padding, borders, and drop-shadow on rows.'
    }, {
        action: () => { open('appRowImage') },
        name: 'Manage Row Image Design',
        text: 'Here you can change the margin and padding of images on rows.'
    }, {
        action: () => { open('appChoiceDesign') },
        name: 'Manage Choice Design',
        text: 'Here you can change the margin, padding, borders, and drop-shadow on choices.'
    }, {
        action: () => { open('appChoiceImage') },
        name: 'Manage Choices Image Design',
        text: 'Here you can change the margin and padding of images on objects.'
    }, {
        action: () => { open('appAddonDesign') },
        name: 'Manage Addon Design',
        text: 'Here you can change the margin,padding, borders, and drop-shadow on Addon.'
    }, {
        action: () => { open('appAddonImage') },
        name: 'Manage Addon Image Design',
        text: 'Here you can change the margin and padding of images on Addon.'
    }, {
        action: () => { open('appFilter') },
        name: 'Manage Filter Design',
        text: 'Here you can change the filters for choices that are selectedand the one\'s you dont have the requirements for.'
    }, {
        action: () => { open('appBackground') },
        name: 'Manage Background Design',
        text: 'Here you can change the color and place images in the background of rows, choices and the whole project.'
    }, {
        action: () => { open('appText') },
        name: 'Manage Text Design',
        text: 'Here you can change the size, font andcolor of the text on titles and text.'
    }, {
        action: () => { open('appMultiChoice') },
        name: 'Manage Multi Choice Design',
        text: 'Here you can change the color, size and font of the  choices that can be selected multiple times.'
    }];
}

// Reads a design JSON file chosen in an "Import Design" field; onLoaded gets the parsed styling after initStyling.
export function importDesignFile(files: FileList | null, onLoaded: (styling: Styling) => void) {
    if (files !== null && files.length === 1 && files[0].type === "application/json") {
        const file = new FileReader;
        file.onload = () => {
            try {
                const data = JSON.parse(file.result as string);
                const oldVersion = (typeof data.version === 'undefined' || data.version === '2.0.0-beta');
                let parsed;

                if (typeof data.styling === 'undefined') {
                    parsed = StylingSchema.safeParse(data);
                } else {
                    parsed = StylingSchema.safeParse(data.styling);
                }
                if (parsed.success) {
                    initStyling(parsed.data, oldVersion);
                    onLoaded(parsed.data);
                    snackbarVariables.labelText = 'Data loaded successfully.';
                    snackbarVariables.isOpen = true;
                } else {
                    snackbarVariables.labelText = 'Filed to load data.';
                    snackbarVariables.isOpen = true;
                    console.error(parsed.error);
                }
            } catch (error) {
                console.log(error);
            }
        };
        file.readAsText(files[0]);
    }
}

export function exportDesignFile(styling: Styling | undefined) {
    if (styling) {
        const design: {version: string, styling: Styling} = {version: appVersion, styling: {}};
        design.styling = styling;

        const saveData = JSON.stringify(design);
        const blob = new Blob([saveData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const filename = `design_${getTimestamp()}.json`;

        a.href = url;
        a.download = filename;
        a.click();

        URL.revokeObjectURL(url);
    }
}

// Deletes from data every key of the given styling-default groups, then the listed extra keys.
export function stripStylingKeys(data: any, groups: object[], extraKeys: string[]) {
    for (const group of groups) {
        for (const key of Object.keys(group)) {
            if (key in data) {
                delete data[key];
            }
        }
    }
    for (const key of extraKeys) {
        if (key in data) {
            delete data[key];
        }
    }
}
