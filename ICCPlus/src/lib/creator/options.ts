// Shared Select option lists for editor dialogs (order and labels are UI-visible).
import { objectWidths } from '$core/store/state/app.svelte';

export const rowTemplates = [
    { text: 'Image Top', value: 1 },
    { text: 'Image Right', value: 2 },
    { text: 'Image Left', value: 3 },
    { text: 'Image Bottom', value: 4 },
    { text: 'Image Center', value: 5 }
];

export const choiceTemplates = [
    { text: 'Image Top', value: 1 },
    { text: 'Image Left', value: 2 },
    { text: 'Image Right', value: 3 },
    { text: 'Image Bottom', value: 4 },
    { text: 'Image Center', value: 5 }
];

export const rowJustifies = [
    { value: 'start' },
    { value: 'center' },
    { value: 'end' },
    { value: 'space-around' },
    { value: 'space-between' }
];

// objectWidths without the leading 'Row' entry.
export const addonWidths = objectWidths.slice(1);
