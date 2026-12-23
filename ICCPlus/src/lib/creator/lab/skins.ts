// Ready skins, built of the same pieces an author builds with (pieces.ts). Most have no colors of their own, so they go with any palette.
import more from './presets.json';
import type { Palette } from '$lib/store/editor/palette';
import type { Skin } from '$lib/store/editor/skin';

const icon = (content: string, w = 40, h = 40) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">${content}</svg>`;
const line = (middle: string) => icon(`<path d="M10 12H122M178 12H290" stroke="{line}" stroke-width="2"/><path d="M10 12L4 8V16ZM290 12L296 8V16Z" fill="{line}"/>${middle}`, 300, 24);
const CORNERS = ['top left', 'top right', 'bottom left', 'bottom right'] as const;
const corners = () => [...CORNERS];
const PINK = '#ff5fa8', ROSE = '#ffb8dc', CREAM = '#fff3b0', LILAC = '#b79bff', WHITE = '#ffffff';

export const GROUPS = ['Cute', 'Fantasy', 'Dark', 'Sci-fi', 'Nature', 'Plain'] as const;
export type Preset = Skin & { group: (typeof GROUPS)[number]; /** The colors and fonts it was drawn for; the author may take them too. */ palette?: Partial<Palette>; fonts?: { title?: string; text?: string } };

/** A plain card to build on. */
export const EMPTY: Skin = { name: 'Your own', corner: { shape: 'round', size: 14 }, inside: 8, effects: { hover: 'lift', taken: 'glow', glow: 10 }, pieces: [{ kind: 'line', style: 'solid', at: 1, width: 2, color: 'line' }] };

const OWN: Preset[] = [
    {
        group: 'Sci-fi', name: 'Steel', corner: { shape: 'cut', size: 14 }, inside: 6, effects: { hover: 'lift', taken: 'glow', glow: 12 },
        pieces: [
            { kind: 'line', style: 'solid', at: 0, width: 2.5, color: 'line' },
            { kind: 'line', style: 'solid', at: 6, width: 1, color: 'second' },
            { kind: 'sticker', art: 'clamp', at: corners(), size: 22, color: 'glow', x: -4, y: -4 },
        ],
        divider: { width: 260, height: 21, svg: line('<path d="M150 4L158 12L150 20L142 12Z" fill="{line}"/><path d="M132 12L136 8L140 12L136 16ZM160 12L164 8L168 12L164 16Z" fill="{line2}"/>') },
    },
    {
        group: 'Sci-fi', name: 'Console', corner: { shape: 'cut', size: 14 }, inside: 7, effects: { hover: 'glow', taken: 'pulse', glow: 14 },
        pieces: [
            { kind: 'line', style: 'solid', at: 4, width: 1, color: 'second' },
            { kind: 'line', style: 'dashes', at: -3, width: 1.5, color: 'second' },
            { kind: 'sticker', art: 'bracket', at: ['top left', 'bottom right'], size: 28, color: 'line', x: -6, y: -6 },
            { kind: 'sticker', art: 'chevrons', at: ['top right'], size: 13, color: 'glow', x: 16, y: 1, isSame: true },
            { kind: 'sticker', art: 'gem', at: ['bottom right'], size: 15, color: 'line', x: 3, y: 3 },
        ],
        divider: { width: 280, height: 18, svg: icon('<path d="M4 6H96L108 18H192L204 6H296" stroke="{line}" stroke-width="3"/><path d="M116 8H184" stroke="{line2}" stroke-width="4" stroke-dasharray="10 5"/>', 300, 24) },
    },
    {
        group: 'Dark', name: 'Blades', corner: { shape: 'cut', size: 10 }, inside: 8, effects: { hover: 'glow', taken: 'pulse', locked: 'dim', glow: 14 },
        pieces: [
            { kind: 'line', style: 'solid', at: 1, width: 2.5, color: 'line' },
            { kind: 'sticker', art: 'horns', at: corners(), size: 42, color: 'line', x: -9, y: -9 },
            { kind: 'sticker', art: 'spikes', at: ['top', 'bottom'], size: 20, color: 'second' },
        ],
        bar: { width: 90, height: 11, svg: icon('<path d="M0 11Q30 11 45 0Q60 11 90 11Z" fill="{line2}"/><path d="M0 11Q12 11 18 5Q24 11 36 11ZM54 11Q66 11 72 5Q78 11 90 11Z" fill="{line}"/>', 90, 11) },
        divider: { width: 280, height: 20, svg: icon('<path d="M0 12Q90 12 150 2Q210 12 300 12Q210 13 150 22Q90 13 0 12Z" fill="{line}"/><path d="M138 12L150 6L162 12L150 18Z" fill="{card}"/>', 300, 24) },
    },
    {
        group: 'Fantasy', name: 'Filigree', corner: { shape: 'scoop', size: 14 }, inside: 13, effects: { hover: 'lift', taken: 'glow', glow: 10 },
        pieces: [
            { kind: 'line', style: 'solid', at: 0, width: 2, color: 'line' },
            { kind: 'line', style: 'solid', at: 5, width: 1, color: 'second' },
            { kind: 'sticker', art: 'curl', at: corners(), size: 34, color: 'line', x: 4, y: 4 },
            { kind: 'sticker', art: 'pearl', at: corners(), size: 7, color: 'glow', x: 2, y: 2 },
        ],
        divider: { width: 280, height: 24, svg: icon('<path d="M6 14H108M192 14H294" stroke="{line}" stroke-width="2"/><path d="M108 14C124 14 128 4 138 6C146 8 142 17 136 14M192 14C176 14 172 4 162 6C154 8 158 17 164 14" stroke="{line}" stroke-width="2.500" stroke-linecap="round"/><path d="M150 5L156 13L150 21L144 13Z" fill="{glow}"/>', 300, 26) },
    },
    {
        group: 'Plain', name: 'Deco', corner: { shape: 'step', size: 16 }, inside: 9, effects: { hover: 'grow', taken: 'shine', glow: 8 },
        pieces: [
            { kind: 'line', style: 'solid', at: 0, width: 2.5, color: 'line' },
            { kind: 'line', style: 'solid', at: 6, width: 1.2, color: 'second' },
            { kind: 'sticker', art: 'fan', at: ['top'], size: 34, color: 'line', y: 2 },
        ],
        divider: { width: 240, height: 22, svg: icon('<path d="M0 6H120M0 12H112M0 18H104M180 6H300M188 12H300M196 18H300" stroke="{line}" stroke-width="2"/><path d="M150 22L128 2H172Z" fill="{line}"/><path d="M150 14L140 5H160Z" fill="{card}"/>', 300, 24) },
    },
    {
        group: 'Dark', name: 'Thorns', corner: { shape: 'round', size: 14 }, inside: 9, effects: { hover: 'lift', taken: 'glow', glow: 10 },
        pieces: [
            { kind: 'line', style: 'solid', at: 1, width: 3, color: 'line' },
            { kind: 'sticker', art: 'thorns', at: corners(), size: 40, color: 'line', x: -8, y: -8 },
            { kind: 'sticker', art: 'rose', at: ['bottom right'], size: 22, color: 'glow', x: 5, y: 5, edge: 2 },
        ],
        divider: { width: 260, height: 24, svg: icon('<path d="M10 13C60 4 90 22 150 13C210 4 240 22 290 13" stroke="{line}" stroke-width="3"/><path d="M60 11L56 1L70 10ZM110 15L108 25L120 16ZM190 11L188 1L200 10ZM238 15L236 25L248 16Z" fill="{line}"/><circle cx="150" cy="13" r="6" fill="{glow}"/>', 300, 26) },
    },
    {
        group: 'Plain', name: 'Pencil', corner: { shape: 'round', size: 0 }, inside: 6, effects: { hover: 'grow', taken: 'none', glow: 0 },
        pieces: [
            { kind: 'line', style: 'pencil', at: 1, width: 1.8, color: 'line' },
            { kind: 'line', style: 'pencil', at: 4, width: 1.2, color: 'second' },
        ],
        divider: { width: 200, height: 14, svg: icon('<path d="M4 9Q80 2 150 8T296 6M20 16Q120 9 280 15" stroke="{line}" stroke-width="3" stroke-linecap="round"/>', 300, 20) },
    },
    {
        group: 'Cute', name: 'Stitched', corner: { shape: 'round', size: 16 }, inside: 9, effects: { hover: 'lift', taken: 'none', locked: 'dim', glow: 0 },
        pieces: [
            { kind: 'line', style: 'solid', at: 1, width: 2, color: 'second' },
            { kind: 'line', style: 'dashes', at: 8, width: 2.2, color: 'line' },
        ],
    },
    {
        group: 'Plain', name: 'Ticket', corner: { shape: 'ticket', size: 12 }, inside: 9, effects: { hover: 'lift', taken: 'shine', glow: 0 },
        pieces: [
            { kind: 'line', style: 'solid', at: 5, width: 1.6, color: 'line' },
            { kind: 'line', style: 'solid', at: 9, width: 1, color: 'second' },
        ],
    },
    {
        group: 'Cute', name: 'Hearts', isVaried: true, tilt: 1, corner: { shape: 'round', size: 20 }, inside: 9, effects: { hover: 'grow', taken: 'glow', glow: 14 }, lines: { hover: PINK, taken: PINK },
        pieces: [
            { kind: 'line', style: 'lace', at: 0, width: 7, color: ROSE },
            { kind: 'line', style: 'solid', at: 3, width: 3, color: PINK },
            { kind: 'line', style: 'dots', at: 9, width: 2, color: ROSE },
            { kind: 'sprinkle', arts: ['shiny heart', 'sparkle', 'shiny star', 'heart'], colors: [PINK, ROSE, CREAM, LILAC], count: 18, size: 22, edge: 2, edgeColor: WHITE, seed: 7, dance: 'twinkle' },
            { kind: 'sticker', art: 'heart bunch', at: ['top left', 'bottom right'], size: 44, x: -14, y: -14, color: PINK, edge: 2.5, edgeColor: WHITE, isSame: true, dance: 'beat' },
            { kind: 'sticker', art: 'bow', at: ['top right'], size: 34, x: 2, y: 2, turn: -14, color: PINK, edge: 2.5, edgeColor: WHITE, dance: 'wiggle' },
            { kind: 'pattern', art: 'heart', size: 26, gap: 18, color: PINK, opacity: 9 },
        ],
        divider: { width: 200, height: 18, svg: icon('<path d="M20 13H128M172 13H280" stroke="#ff5fa8" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/><path d="M150 24C138 15 137 9 141 5C145 2 149 4 150 8C151 4 155 2 159 5C163 9 162 15 150 24Z" fill="#ff5fa8"/>', 300, 26) },
    },
    {
        group: 'Cute', name: 'Leopard', isVaried: true, corner: { shape: 'round', size: 16 }, inside: 9, effects: { hover: 'grow', taken: 'glow', glow: 12 }, lines: { hover: '#e0a552', taken: '#ff5fa8' },
        pieces: [
            { kind: 'line', style: 'solid', at: 1, width: 5, color: '#e0a552' },
            { kind: 'line', style: 'dots', at: 1, width: 3, color: '#4a2a18' },
            { kind: 'line', style: 'solid', at: 5, width: 1.5, color: PINK },
            { kind: 'sticker', art: 'leopard heart', at: ['top left', 'bottom right'], size: 34, x: 2, y: 2, turn: -16, color: '#f0b765', edge: 2.5, edgeColor: WHITE, isSame: true, dance: 'beat' },
            { kind: 'sticker', art: 'lips', at: ['bottom left'], size: 26, x: 8, y: 1, turn: -10, color: PINK, edge: 2, edgeColor: WHITE, isSame: true },
            { kind: 'sticker', art: 'sparkles', at: ['top right'], size: 28, x: 3, y: 3, color: CREAM, edge: 1.5, edgeColor: PINK, dance: 'twinkle' },
            { kind: 'pattern', art: 'leopard', size: 70, gap: 0, color: '#e0a552', opacity: 14 },
        ],
    },
    {
        group: 'Fantasy', name: 'Runes', corner: { shape: 'cut', size: 22 }, inside: 10, effects: { hover: 'glow', taken: 'pulse', glow: 16 },
        pieces: [
            { kind: 'line', style: 'solid', at: 0, width: 2.5, color: 'line' },
            { kind: 'line', style: 'dashes', at: 6, width: 2.5, color: 'second' },
            { kind: 'line', style: 'solid', at: 11, width: 1, color: 'second' },
            { kind: 'sticker', art: 'rune', at: ['top', 'bottom'], size: 28, color: 'line', edge: 2 },
        ],
        divider: { width: 280, height: 20, svg: line('<path d="M134 4V20M134 8L142 4M150 4L144 12L150 20M158 4V20M158 12L166 8M158 20L166 16" stroke="{glow}" stroke-width="2.500"/>') },
    },
    {
        group: 'Nature', name: 'Night sky', isVaried: true, corner: { shape: 'round', size: 18 }, inside: 9, effects: { hover: 'glow', taken: 'glow', glow: 14 },
        pieces: [
            { kind: 'line', style: 'solid', at: 1, width: 1.5, color: 'line' },
            { kind: 'line', style: 'dots', at: 7, width: 2, color: 'second' },
            { kind: 'sticker', art: 'moon', at: ['top left'], size: 30, color: 'glow', x: 3, y: 3, edge: 2, dance: 'wiggle' },
            { kind: 'sprinkle', arts: ['sparkle', 'star', 'pearl'], colors: ['glow', 'line'], count: 16, size: 17, seed: 4, dance: 'twinkle' },
        ],
    },
];

/** Those of presets.json bring colors and fonts of their own. */
export const SKINS: Preset[] = [...more as unknown as Preset[], ...OWN];
