// ICC Plus version this format matches; saved into project.json as `version`.
export const appVersion = '2.11.4';

export const DISABLED = -1;
export const INACTIVE = 0;
export const ACTIVE = 1;
export const FULL = 2;

export const SUBTRACT = -1;
export const ADD = 1;

export const NUMBER = 0;
export const POINT = 1
export const CHOICE = 2;
export const ROW = 3;
export const GROUP = 4;
export const WORD = 5;
export const GLOBALREQ = 6;

/** Settings, "Choices per row": the most the reader wants to see side by side. */
export const PER_ROW_LIMITS = [
    { text: 'Default (Creator Setting)', value: 'default' },
    { text: '2 per row', value: 'col-6' },
    { text: '3 per row', value: 'col-4' },
    { text: '4 per row', value: 'col-3' },
];
export const CROPPER_POSITIONS = ['top-left', 'top-center', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right']
    .map((text, value) => ({ text, value }));
