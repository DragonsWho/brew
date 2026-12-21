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

export const borderStyles = ['solid', 'dotted', 'dashed', 'double', 'groove', 'ridge', 'inset', 'outset', 'hidden'];

export const borderImageRepeat = ['stretch', 'repeat', 'round', 'space'];

export const fitStyles = [{
    value: "fill",
    text: "Fill: The replaced content is sized to fill the element's content box. If necessary, the object will be stretched or squished to fit"
}, {
    value: "contain",
    text: "Contain: The replaced content is scaled to maintain its aspect ratio while fitting within the element's content box"
}, {
    value: "cover",
    text: "Cover: The replaced content is sized to maintain its aspect ratio while filling the element's entire content box. The object will be clipped to fit"
}, {
    value: "scale-down",
    text: "Scale-down: The content is sized as if none or contain were specified (would result in a smaller concrete object size)"
}, {
    value: "none",
    text: "None: The replaced content is not resized"
}];
