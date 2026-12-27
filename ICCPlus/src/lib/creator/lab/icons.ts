// Icons that more than one window has, 24 x 24, lines.
export const KEY = 'M12.5 12a4.500 4.500 0 1 0-9 0a4.500 4.500 0 1 0 9 0H22M18 12v4M21.500 12v3';
export const GEAR = 'M10.1 5.3L10.4 2.6L13.6 2.6L13.9 5.3L15.5 5.9L17.5 4.2L19.8 6.5L18.1 8.5L18.7 10.1L21.4 10.4L21.4 13.6L18.7 13.9L18.1 15.5L19.8 17.5L17.5 19.8L15.5 18.1L13.9 18.7L13.6 21.4L10.4 21.4L10.1 18.7L8.5 18.1L6.5 19.8L4.2 17.5L5.9 15.5L5.3 13.9L2.6 13.6L2.6 10.4L5.3 10.1L5.9 8.5L4.2 6.5L6.5 4.2L8.5 5.9zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z';

/** `Icon.svelte` draws them: a sign typed as a letter looks different with every font. */
export const ICONS = {
    key: KEY,
    back: 'M20 12H4.500M11 5l-7 7 7 7', right: 'M4 12h15.500M13 5l7 7-7 7', up: 'M12 20V4.500M5 11l7-7 7 7', down: 'M12 4v15.500M5 13l7 7 7-7',
    top: 'M5 3.500h14M12 21V8.500M6 14l6-6 6 6', bottom: 'M5 20.500h14M12 3v12.500M6 10l6 6 6-6',
    less: 'M6 15l6-6 6 6', more: 'M6 9l6 6 6-6', x: 'M7 7l10 10M17 7L7 17', check: 'M5 12.500l4.500 4.500L19 7.500', out: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
    pencil: 'M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500l3.500 3.500', again: 'M20 12a8 8 0 1 1-2.400-5.700L20 8.500M20 3.500v5h-5', play: 'M7 4.500v15l12-7.500z', list: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1', compare: 'M9 4H4v16h5M15 4h5v16h-5M12 2v20',
} as const;
