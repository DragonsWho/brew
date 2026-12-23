// Ready skins: frames in nine parts (skin.ts). They have no colors of their own, so each goes with any palette.
import type { Skin } from '$lib/store/editor/skin';

/** One corner drawn in the upper left 100 × 100, mirrored to the others, and the lines between them. */
const frame = (corner: string, edges = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300" fill="none">${edges}<g id="c">${corner}</g><use href="#c" transform="matrix(-1 0 0 1 300 0)"/><use href="#c" transform="matrix(1 0 0 -1 0 300)"/><use href="#c" transform="matrix(-1 0 0 -1 300 300)"/></svg>`;
const icon = (content: string, w = 40, h = 40) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">${content}</svg>`;
/** Straight lines along all four sides, between the corners, `at` px from the edge. */
const sides = (at: number, width: number, color = '{line}') => `<path d="M100 ${at}H200M100 ${300 - at}H200M${at} 100V200M${300 - at} 100V200" stroke="${color}" stroke-width="${width}"/>`;

const gem = icon('<path d="M20 3L37 20L20 37L3 20Z" fill="{card}" stroke="{line}" stroke-width="3"/><path d="M20 12L28 20L20 28L12 20Z" fill="{glow}"/>');
const line = (middle: string) => icon(`<path d="M10 12H122M178 12H290" stroke="{line}" stroke-width="2"/><path d="M10 12L4 8V16ZM290 12L296 8V16Z" fill="{line}"/>${middle}`, 300, 24);

export const SKINS: Skin[] = [
    {
        name: 'Steel', corner: { shape: 'cut', size: 14 }, inside: 5, effects: { hover: 'lift', taken: 'glow', glow: 12 },
        frame: { width: 36, out: 3, svg: frame('<path d="M8 100V44L44 8H100" stroke="{line}" stroke-width="7"/><path d="M24 100V52L52 24H100" stroke="{line2}" stroke-width="3"/><path d="M8 74V44L44 8H74" stroke="{glow}" stroke-width="12"/>', sides(8, 7) + sides(24, 3, '{line2}')) },
        divider: { width: 260, height: 21, svg: line('<path d="M150 4L158 12L150 20L142 12Z" fill="{line}"/><path d="M132 12L136 8L140 12L136 16ZM160 12L164 8L168 12L164 16Z" fill="{line2}"/>') },
    },
    {
        name: 'Console', corner: { shape: 'cut', size: 12 }, inside: 6, effects: { hover: 'glow', taken: 'pulse', glow: 14 },
        frame: { width: 40, out: 5, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300" fill="none"><path d="M12 34V58L30 76V100V262L38 288H100H224L240 272L288 240V200V76L272 60V38L246 12H200H100L84 28H34Z" stroke="{line2}" stroke-width="4"/><path d="M12 92V12H92M288 208V288H208" stroke="{line}" stroke-width="9"/><path d="M26 74V26H74" stroke="{line}" stroke-width="4"/><path d="M42 42H60L42 60Z" fill="{glow}"/><path d="M62 288L50 276L38 288ZM12 230L24 242L12 254Z" fill="{line}"/><path d="M258 44L272 58M250 52L264 66" stroke="{line}" stroke-width="5"/></svg>' },
        ornaments: [{ at: 'bottom right', size: 20, x: 4, y: 4, svg: gem }],
        divider: { width: 280, height: 18, svg: icon('<path d="M4 6H96L108 18H192L204 6H296" stroke="{line}" stroke-width="3"/><path d="M116 8H184" stroke="{line2}" stroke-width="4" stroke-dasharray="10 5"/>', 300, 24) },
    },
    {
        name: 'Blades', corner: { shape: 'cut', size: 10 }, inside: 6, effects: { hover: 'glow', taken: 'pulse', locked: 'dim', glow: 14 },
        frame: { width: 48, out: 9, svg: frame('<path d="M22 100V52Q24 30 0 0Q30 24 52 22H100" fill="none" stroke="{line}" stroke-width="5"/><path d="M0 0Q26 30 24 72Q40 40 34 34Q40 40 72 24Q30 26 0 0Z" fill="{line}"/><path d="M22 100Q12 84 8 62Q20 74 24 92ZM100 22Q84 12 62 8Q74 20 92 24Z" fill="{line2}"/>', sides(22, 5)) },
        bar: { width: 90, height: 11, svg: icon('<path d="M0 11Q30 11 45 0Q60 11 90 11Z" fill="{line2}"/><path d="M0 11Q12 11 18 5Q24 11 36 11ZM54 11Q66 11 72 5Q78 11 90 11Z" fill="{line}"/>', 90, 11) },
        divider: { width: 280, height: 20, svg: icon('<path d="M0 12Q90 12 150 2Q210 12 300 12Q210 13 150 22Q90 13 0 12Z" fill="{line}"/><path d="M138 12L150 6L162 12L150 18Z" fill="{card}"/>', 300, 24) },
    },
    {
        name: 'Filigree', corner: { shape: 'scoop', size: 12 }, inside: 13, effects: { hover: 'lift', taken: 'glow', glow: 10 },
        frame: { width: 52, out: 4, svg: frame('<path d="M10 100V48Q38 48 48 10H100" stroke="{line}" stroke-width="4"/><path d="M22 100V60Q56 58 60 22H100" stroke="{line2}" stroke-width="2"/><path d="M34 34C60 24 84 34 80 50C77 62 62 60 64 50C65 45 71 45 72 49M34 34C24 60 34 84 50 80C62 77 60 62 50 64C45 65 45 71 49 72" stroke="{line}" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="34" r="6" fill="{glow}"/><circle cx="12" cy="12" r="5" fill="{line}"/>', sides(10, 4) + sides(22, 2, '{line2}')) },
        divider: { width: 280, height: 24, svg: icon('<path d="M6 14H108M192 14H294" stroke="{line}" stroke-width="2"/><path d="M108 14C124 14 128 4 138 6C146 8 142 17 136 14M192 14C176 14 172 4 162 6C154 8 158 17 164 14" stroke="{line}" stroke-width="2.500" stroke-linecap="round"/><path d="M150 5L156 13L150 21L144 13Z" fill="{glow}"/>', 300, 26) },
    },
    {
        name: 'Deco', corner: { shape: 'step', size: 16 }, inside: 7, effects: { hover: 'grow', taken: 'shine', glow: 8 },
        frame: { width: 44, out: 3, svg: frame('<path d="M8 100V46H27V27H46V8H100" stroke="{line}" stroke-width="6"/><path d="M22 100V60H41V41H60V22H100" stroke="{line2}" stroke-width="3"/><path d="M8 34V8H34M8 20L20 8" stroke="{line}" stroke-width="4"/>', sides(8, 6) + sides(22, 3, '{line2}')) },
        ornaments: [{ at: 'top', size: 34, y: 2, svg: icon('<path d="M20 30A14 14 0 0 1 34 16M20 30A14 14 0 0 0 6 16M20 30V10M20 30L12 12M20 30L28 12" stroke="{line}" stroke-width="2.500"/>') }],
        divider: { width: 240, height: 22, svg: icon('<path d="M0 6H120M0 12H112M0 18H104M180 6H300M188 12H300M196 18H300" stroke="{line}" stroke-width="2"/><path d="M150 22L128 2H172Z" fill="{line}"/><path d="M150 14L140 5H160Z" fill="{card}"/>', 300, 24) },
    },
    {
        name: 'Thorns', corner: { shape: 'round', size: 14 }, inside: 7, effects: { hover: 'lift', taken: 'glow', glow: 10 },
        frame: { width: 56, out: 9, svg: frame('<path d="M22 100C14 70 34 52 24 34C40 30 56 14 78 26C88 30 94 24 100 22" stroke="{line}" stroke-width="6" stroke-linecap="round"/><path d="M22 74L4 64L26 60ZM30 46L8 36L28 34ZM46 30L36 8L56 24ZM74 24L64 4L84 24Z" fill="{line}"/><path d="M30 34Q58 40 66 62Q40 60 30 34Z" fill="{line2}"/><path d="M32 36Q50 46 60 58" stroke="{card}" stroke-width="2"/><circle cx="29" cy="30" r="9" fill="{glow}"/>', sides(22, 6)) },
        divider: { width: 260, height: 24, svg: icon('<path d="M10 13C60 4 90 22 150 13C210 4 240 22 290 13" stroke="{line}" stroke-width="3"/><path d="M60 11L56 1L70 10ZM110 15L108 25L120 16ZM190 11L188 1L200 10ZM238 15L236 25L248 16Z" fill="{line}"/><circle cx="150" cy="13" r="6" fill="{glow}"/>', 300, 26) },
    },
    {
        name: 'Pencil', corner: { shape: 'round', size: 8 }, inside: 5, effects: { hover: 'grow', taken: 'none', glow: 0 },
        frame: { width: 40, out: 4, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300" fill="none" stroke="{line}" stroke-linecap="round"><path d="M4 16Q50 10 100 13H200Q250 16 298 11M288 3Q284 50 287 100V200Q290 250 285 297M296 288Q250 284 200 287H100Q50 290 3 285M13 298Q17 250 13 200V100Q10 50 15 4" stroke-width="5"/><path d="M12 8Q50 18 100 19H200Q250 14 291 20M281 10Q292 50 293 100V200Q286 250 292 290M290 280Q250 292 200 293H100Q50 282 8 291M8 290Q8 250 7 200V100Q16 50 8 10" stroke="{line2}" stroke-width="3"/></svg>' },
        divider: { width: 200, height: 14, svg: icon('<path d="M4 9Q80 2 150 8T296 6M20 16Q120 9 280 15" stroke="{line}" stroke-width="3" stroke-linecap="round"/>', 300, 20) },
    },
    {
        name: 'Stitched', corner: { shape: 'round', size: 16 }, inside: 7, effects: { hover: 'lift', taken: 'none', locked: 'dim', glow: 0 },
        frame: { width: 34, out: 0, isRepeated: true, svg: frame('<path d="M28 100V58Q28 28 58 28H100" stroke="{line}" stroke-width="7" stroke-dasharray="17 11" stroke-linecap="round"/><path d="M4 100V48Q4 4 48 4H100" stroke="{line2}" stroke-width="7"/>', sides(4, 7, '{line2}') + '<path d="M108 28H142M158 28H192M108 272H142M158 272H192M28 108V142M28 158V192M272 108V142M272 158V192" stroke="{line}" stroke-width="7" stroke-linecap="round"/>') },
    },
    {
        name: 'Ticket', corner: { shape: 'ticket', size: 12 }, inside: 8, effects: { hover: 'lift', taken: 'shine', glow: 0 },
        frame: { width: 30, out: 0, svg: frame('<path d="M22 70V22H100" stroke="{line}" stroke-width="5"/><path d="M36 60V36H100" stroke="{line2}" stroke-width="3"/><circle cx="22" cy="82" r="3" fill="{line}"/>', '<path d="M100 22H200M100 278H200" stroke="{line}" stroke-width="5"/><path d="M100 36H200M100 264H200" stroke="{line2}" stroke-width="3"/>') },
    },
    {
        name: 'Hearts', corner: { shape: 'round', size: 20 }, inside: 6, effects: { hover: 'grow', taken: 'glow', glow: 10 },
        frame: { width: 36, out: 3, svg: frame('<path d="M10 100V60Q10 10 60 10H100" stroke="{line}" stroke-width="8"/>', sides(10, 8)) },
        ornaments: [{ at: 'top right', size: 30, x: 4, y: 2, svg: icon('<path d="M20 35C4 23 2 14 8 8C13 4 18 7 20 12C22 7 27 4 32 8C38 14 36 23 20 35Z" fill="{line}" stroke="{card}" stroke-width="3"/>') },
            { at: 'top right', size: 16, x: 24, y: 12, svg: icon('<path d="M20 35C4 23 2 14 8 8C13 4 18 7 20 12C22 7 27 4 32 8C38 14 36 23 20 35Z" fill="{glow}" stroke="{card}" stroke-width="3"/>') }],
        divider: { width: 200, height: 18, svg: icon('<path d="M20 13H128M172 13H280" stroke="{line}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/><path d="M150 24C138 15 137 9 141 5C145 2 149 4 150 8C151 4 155 2 159 5C163 9 162 15 150 24Z" fill="{line}"/>', 300, 26) },
    },
    {
        name: 'Runes', corner: { shape: 'cut', size: 23 }, inside: 8, effects: { hover: 'glow', taken: 'pulse', glow: 16 },
        frame: { width: 50, out: 2, svg: frame('<path d="M8 100V54L54 8H100" stroke="{line}" stroke-width="6"/><path d="M34 100V66L66 34H100" stroke="{line2}" stroke-width="3"/><path d="M14 78H28M21 68V88M28 58L38 68M40 40L52 52M58 28L68 38M78 14V28M68 21H88" stroke="{glow}" stroke-width="4"/>', sides(8, 6) + sides(34, 3, '{line2}')) },
        ornaments: [{ at: 'top', size: 28, svg: icon('<circle cx="20" cy="20" r="16" fill="{card}" stroke="{line}" stroke-width="3"/><path d="M20 9V31M20 13L28 20L20 24M20 17L12 11" stroke="{glow}" stroke-width="3"/>') }],
        divider: { width: 280, height: 20, svg: line('<path d="M134 4V20M134 8L142 4M150 4L144 12L150 20M158 4V20M158 12L166 8M158 20L166 16" stroke="{glow}" stroke-width="2.500"/>') },
    },
];
