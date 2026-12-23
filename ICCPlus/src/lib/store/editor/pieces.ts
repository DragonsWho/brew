// A frame built of pieces: lines that follow the shape of the card (drawn in lines.ts), stickers at its edges, a sprinkle of them, a
// pattern on it. Pieces are data in the skin; here they become SVG, skin.ts puts it on the cards.
import { hexFrom, lchOf } from './color';
import type { Ornament, Skin } from './skin';
import { ARTS } from './stickers';

export const STYLES = ['solid', 'dashes', 'dots', 'lace', 'beads', 'pencil', 'double', 'rope', 'stripe', 'zigzag', 'wave', 'drips', 'icicles', 'barbed'] as const;
export const SIDES = ['top', 'right', 'bottom', 'left'] as const;
export const COLORS = ['line', 'second', 'glow', 'accent', 'card', 'page', 'title'] as const;
export const BLOCKS = ['stripes', 'checks', 'grid', 'dots', 'leopard', 'scales', 'hexagons', 'ruled', 'halftone'] as const;
export const DANCES = ['none', 'beat', 'wiggle', 'twinkle', 'spin'] as const;
/** A name of COLORS, which follows the palette and the state of the card, or #rrggbb. */
export type Tint = string;
type Whens = NonNullable<Ornament['when']>;
/** On which cards: small ones hold a title alone, large ones are wide. Nothing said: on all. */
export const SIZES = ['usual', 'small', 'large'] as const;
type Size = (typeof SIZES)[number];
type Sized = { on?: Size | Size[]; /** Of the panel, never kept: the author points at another piece. */ isFaint?: boolean };
export const isOn = (piece: Sized, size: Size) => !piece.on || [piece.on].flat().includes(size);

/** All lengths are px. */
export type Line = { kind: 'line'; style: (typeof STYLES)[number]; /** Of beads: a name of ARTS. */ art?: string; /** From the edge of the card inwards; less than 0: outside. */ at: number; width: number; color: Tint; /** Of stripes: what is between them. */ second?: Tint; /** Of stripes: every other one. */ third?: Tint; /** Not said: on all (drips and icicles: above), with a corner where two of them meet. */ sides?: (typeof SIDES)[number][]; /** Moved as a whole, right and down: a hard shadow. */ x?: number; y?: number };
export type Sticker = { kind: 'sticker'; /** A name of ARTS, `text:` and a sign or an emoji, or a small picture as data. */ art: string; at: Ornament['at'][]; size: number; x?: number; y?: number; turn?: number; color: Tint; /** A border around it, px. */ edge?: number; edgeColor?: Tint; /** Not mirrored at the other side. */ isSame?: boolean; when?: Whens; dance?: (typeof DANCES)[number] };
export type Sprinkle = { kind: 'sprinkle'; arts: string[]; colors: Tint[]; count: number; size: number; edge?: number; edgeColor?: Tint; seed: number; when?: Whens; dance?: (typeof DANCES)[number] };
export type Pattern = { kind: 'pattern'; art: string; size: number; gap: number; color: Tint; /** Percent. */ opacity: number };
export type Piece = (Line | Sticker | Sprinkle | Pattern) & Sized;

export const STRIPS = ['none', 'solid', 'dashes', 'dots', 'lace', 'beads', 'wave', 'fade'] as const;
/** A decoration as wide as its place: under the titles, between the rows, along the edge of the points bar. */
export type Strip = { line: (typeof STRIPS)[number]; /** Of a row of beads. */ bead?: string; /** In the middle and at the ends. */ middle?: string; ends?: string; color: Tint; second?: Tint; edge?: number; edgeColor?: Tint; /** px */ size: number; /** Percent of the place. */ width: number };

const f = (n: number) => +n.toFixed(2);
const braces: Record<string, string> = { line: '{line}', second: '{line2}', glow: '{glow}', accent: '{accent}', card: '{card}', page: '{page}', title: '{title}' };
export const tint = (color: Tint) => braces[color] ?? color;
export const lighter = (color: Tint, by: number) => {
    if (!color.startsWith('#')) return by > 0 ? '{glow}' : '{card}';
    const [l, c, h] = lchOf(color);
    return hexFrom([Math.max(0, Math.min(1, l + by)), c, h]);
};
export const nest = (inner: string, at: string) => `<svg ${at} overflow="visible">${inner}</svg>`;
export const mark = (style: string, width: number) => (style === 'lace' ? { wide: width * 2.2, step: width * 1.9 } : { wide: width, step: width * 2.4 });

/** A sign that is not an emoji by itself (an anchor, a suit) stays one, and takes the color. */
const sign = (text: string) => text.replace(/(?!\p{Emoji_Presentation}|[\d#*])\p{Emoji}(?!\uFE0F|\uFE0E)/gu, '$&\uFE0E');

/** What is inside the SVG of a sticker. */
export function artOf(name: string, color: Tint, edge = 0, edgeColor: Tint = 'card'): string {
    const main = tint(color), rim = tint(edgeColor);
    if (name.startsWith('text:')) return `<text x="20" y="20" font-size="30" text-anchor="middle" dominant-baseline="central" fill="${main}"${edge ? ` stroke="${rim}" stroke-width="${f(edge * 2)}" stroke-linejoin="round" paint-order="stroke"` : ''}>${sign(name.slice(5).replace(/[<>&"]/g, ''))}</text>`;
    const art = ARTS[name] ?? ARTS.heart;
    const top = (art.top ?? '').replaceAll('{main}', main).replaceAll('{light}', lighter(color, .2)).replaceAll('{dark}', color === 'card' ? '{line}' : lighter(color, -.25));
    const body = art.isLine ? `<g fill="none" stroke="${main}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${art.body}</g>` : `<g fill="${main}">${art.body}</g>`;
    const under = edge ? `<g fill="${art.isLine ? 'none' : rim}" stroke="${rim}" stroke-width="${f((art.isLine ? 2.6 : 0) + edge * 2)}" stroke-linejoin="round" stroke-linecap="round">${art.body}</g>` : '';
    return under + body + top;
}
export const isOwnPicture = (art: string) => art.startsWith('data:image/');
export const beadOf = (art: string, color: Tint, edge = 0, edgeColor?: Tint) => (isOwnPicture(art) ? `<image href="${art}" width="40" height="40"/>` : artOf(art, color, edge, edgeColor));

/** A strip: its picture takes the whole width of its place, whatever that is. */
export function stripSvg({ line, bead = 'heart', middle = line === 'beads' ? bead : undefined, ends, color, second = color, size, edge, edgeColor }: Strip): string {
    const y = size / 2, w = Math.max(1, size / 9), room = middle ? size * .75 : 0, end = ends ? size * .5 : 0;
    // From the end to the middle, and mirrored on: what goes along the line stays the same on both sides.
    const half = (inner: string) => `<svg x="${f(end)}" width="50%" height="100%" overflow="hidden"><svg x="${f(-end - room)}" width="100%" height="100%" overflow="hidden"><svg x="${f(end + room)}" width="100%" height="100%">${inner}</svg></svg></svg>`;
    const rule = (extra: string) => `<line x1="0" y1="${f(y)}" x2="100%" y2="${f(y)}" stroke="${tint(second)}" ${extra}/>`;
    const step = size * .8, { wide, step: apart } = mark(line === 'lace' ? 'lace' : 'dots', line === 'lace' ? size / 3 : size / 5);
    const inner = line === 'solid' ? rule(`stroke-width="${f(w)}"`) : line === 'dashes' ? rule(`stroke-width="${f(w * 1.4)}" stroke-linecap="round" stroke-dasharray="${f(w * 4)} ${f(w * 4)}" stroke-dashoffset="${f(-w * 2)}"`)
        : line === 'dots' || line === 'lace' ? rule(`stroke-width="${f(wide)}" stroke-linecap="round" stroke-dasharray="0 ${f(apart)}" stroke-dashoffset="${f(-apart / 2)}"`)
        : line === 'fade' ? `<rect y="${f(y - w / 2)}" width="100%" height="${f(w)}" fill="url(#f)"/>`
        : line === 'beads' ? `<rect width="100%" height="100%" fill="url(#b)"/>` : line === 'wave' ? `<rect width="100%" height="100%" fill="url(#w)"/>` : '';
    const defs = line === 'beads' ? `<pattern id="b" patternUnits="userSpaceOnUse" width="${f(step)}" height="${f(size)}"><g transform="translate(${f((step - size * .6) / 2)} ${f(size * .2)}) scale(${f(size * .6 / 40 * 100) / 100})">${beadOf(bead, second)}</g></pattern>`
        : line === 'wave' ? `<pattern id="w" patternUnits="userSpaceOnUse" width="${f(size * 1.6)}" height="${f(size)}"><path d="M${f(-size * 1.6)} ${f(y)}Q${f(-size * 1.2)} ${f(-size * .1)} ${f(-size * .8)} ${f(y)}${[0, .8, 1.6, 2.4].map((n) => `T${f(size * n)} ${f(y)}`).join('')}" fill="none" stroke="${tint(second)}" stroke-width="${f(w * 1.3)}"/></pattern>`
        : line === 'fade' ? `<linearGradient id="f"><stop offset="0" stop-color="${tint(second)}" stop-opacity="0"/><stop offset="1" stop-color="${tint(second)}"/></linearGradient>` : '';
    const put = (art: string, at: string, flip = 1) => nest(`<g transform="scale(${flip} 1) translate(${f(-size / 2)} 0) scale(${f(size / 52 * 1000) / 1000}) translate(6 6)">${beadOf(art, color, edge ? edge * 40 / size : 0, edgeColor)}</g>`, at);
    const both = inner ? half(inner) + nest(`<g transform="scale(-1 1)">${nest(half(inner), 'width="100%" height="100%"')}</g>`, 'x="100%" width="100%" height="100%"') : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs>${defs}</defs>${both}${middle ? put(middle, 'x="50%"') : ''}${ends ? put(ends, `x="${f(size / 2)}"`) + put(ends, `x="100%"`, -1).replace('translate(', `translate(${f(size / 2)} 0) translate(`) : ''}</svg>`;
}
const DANCE: Record<string, string> = {
    beat: '<animateTransform attributeName="transform" type="scale" values="1;1.180;1;1.100;1" dur="1.200s" repeatCount="indefinite" additive="sum"/>',
    wiggle: '<animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur=".8s" repeatCount="indefinite" additive="sum"/>',
    twinkle: '<animate attributeName="opacity" values="1;.5;1" dur="1.400s" repeatCount="indefinite"/>', spin: '<animateTransform attributeName="transform" type="rotate" values="0;360" dur="6s" repeatCount="indefinite" additive="sum"/>',
};
/** A sticker as an SVG of its own; its room is a little larger than the drawing, for the edge and the turn. */
export function stickerSvg(art: string, color: Tint, { edge = 0, edgeColor, turn = 0, flip = [1, 1], dance, size = 30, isFaint }: { isFaint?: boolean; edge?: number; edgeColor?: Tint; turn?: number; flip?: [number, number]; dance?: string; size?: number } = {}) {
    const content = isOwnPicture(art) ? `<image href="${art}" width="40" height="40"/>` : artOf(art, color, edge * 40 / size, edgeColor);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 52 52" width="52" height="52"${isFaint ? ' opacity=".1"' : ''}><g transform="translate(20 20)"><g transform="scale(${flip[0]} ${flip[1]}) rotate(${f(turn)})"><g>${DANCE[dance ?? ''] ?? ''}<g transform="translate(-20 -20)">${content}</g></g></g></g></svg>`;
}
/** The picture of a sticker is so much larger than its drawing. */
export const ROOM = 52 / 40;

/** Numbers that look like chance and are the same for the same seed. */
function dice(seed: number) {
    let n = seed * 2654435761 % 4294967296;
    return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
}
const OTHER: Record<string, string> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };
const mirrored = (at: Ornament['at'], across: boolean, down: boolean) => at.split(' ').map((side) => ((side === 'left' || side === 'right' ? across : down) ? OTHER[side] : side)).join(' ') as Ornament['at'];
/** The stickers of a piece. `twist` tells cards apart: 0 as it was made, then mirrored one way and the other, a sprinkle thrown anew. */
export function ornamentsOf(piece: (Sticker | Sprinkle) & Sized, twist = 0): Ornament[] {
    const { edge, edgeColor, when, dance, size, isFaint } = piece;
    if (piece.kind === 'sticker') return piece.at.map((place) => {
        const at = mirrored(place, twist % 2 === 1, twist % 4 > 1);
        // Mirrored from side to side; upside down only what is made for a corner: a heart stands on its point everywhere.
        const isUpright = ARTS[piece.art]?.group !== 'Corners' && !/leaf|fern/.test(piece.art);
        const flip: [number, number] = piece.isSame ? [1, 1] : [at.includes('right') ? -1 : 1, at.includes('bottom') && !isUpright ? -1 : 1];
        // A sign, a tick or a picture is turned with its corner, but never written backwards.
        const isReadable = piece.art === 'tick' || piece.art.startsWith('text:') || isOwnPicture(piece.art);
        const svg = stickerSvg(piece.art, piece.color, { isFaint, edge, edgeColor, dance, size, flip: isReadable ? [1, 1] : flip, turn: (piece.turn ?? 0) * (isReadable ? flip[0] * flip[1] : 1) });
        // A corner piece is drawn from its edges inwards, everything else stands on the corner with its middle.
        const inwards = ARTS[piece.art]?.group === 'Corners' && at.includes(' ') ? size * .35 : 0;
        return { svg, at, size: size * ROOM, x: (piece.x ?? 0) + inwards, y: (piece.y ?? 0) + inwards, when };
    });
    const look = dice(piece.seed), roll = dice(piece.seed + twist * 97), corners: Ornament['at'][] = ['top left', 'top right', 'bottom right', 'bottom left'];
    // A handful of drawings, each used a few times at different sizes: they look like many and weigh little.
    const drawings = Array.from({ length: Math.min(7, Math.max(3, piece.arts.length, piece.colors.length)) }, (_, i) => stickerSvg(piece.arts[i % piece.arts.length] ?? 'heart', piece.colors[(i + Math.floor(i / piece.arts.length)) % piece.colors.length] ?? 'line', { edge, edgeColor, turn: look() * 50 - 25, dance, size, isFaint }));
    return Array.from({ length: Math.min(24, piece.count) }, (_, i) => {
        // The first ones gather at the corners, the rest go along the edges, mostly above and below.
        const big = size * (i % 3 === 0 ? 1.15 : i % 3 === 1 ? .75 : .5) * (.85 + roll() * .3), far = roll() < .5;
        const at = i < piece.count * .45 ? corners[(i + piece.seed + twist) % 4] : (['top', 'bottom', 'top', 'bottom', 'left', 'right'] as const)[Math.floor(roll() * 6)], isCorner = at.includes(' ');
        const svg = drawings[Math.floor(roll() * drawings.length)], ring = Math.floor(i / 4) * size * .8;
        return { svg, at, size: big * ROOM, when, ...(isCorner ? { x: roll() * 6 + (far ? ring : 0), y: roll() * 6 + (far ? 0 : ring * .6) } : { along: 8 + roll() * 84 }) };
    });
}

const block = (name: string, size: number, color: string): string | undefined => {
    const s = size, h = s / 2, svg = (w: number, content: string, tall = w) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(tall)}" width="${f(w)}" height="${f(tall)}">${content}</svg>`;
    if (name === 'stripes') return svg(s, `<path d="M${-h} ${h}L${h} ${-h}M0 ${s}L${s} 0M${h} ${s + h}L${s + h} ${h}" stroke="${color}" stroke-width="${f(s * .35)}"/>`);
    if (name === 'checks') return svg(s, `<path d="M0 0H${h}V${h}H0ZM${h} ${h}H${s}V${s}H${h}Z" fill="${color}"/>`);
    if (name === 'grid') return svg(s, `<path d="M0 0H${s}M0 0V${s}" stroke="${color}" stroke-width="2"/>`);
    if (name === 'dots') return svg(s, `<circle cx="${f(s / 4)}" cy="${f(s / 4)}" r="${f(s / 9)}" fill="${color}"/><circle cx="${f(s * .75)}" cy="${f(s * .75)}" r="${f(s / 9)}" fill="${color}"/>`);
    if (name === 'scales') return svg(s, `<path d="M0 0A${h} ${h} 0 0 0 ${s} 0M${-h} ${h}A${h} ${h} 0 0 0 ${h} ${h}A${h} ${h} 0 0 0 ${s + h} ${h}M0 ${s}A${h} ${h} 0 0 0 ${s} ${s}" fill="none" stroke="${color}" stroke-width="1.500"/>`);
    if (name === 'hexagons') { const a = s / Math.sqrt(3); return svg(s, `<path d="M${h} 0V${f(a / 2)}L0 ${f(a)}V${f(a * 2)}L${h} ${f(a * 2.5)}V${f(a * 3)}M${h} ${f(a / 2)}L${s} ${f(a)}V${f(a * 2)}L${h} ${f(a * 2.5)}" fill="none" stroke="${color}" stroke-width="1.500"/>`, a * 3); }
    if (name === 'ruled') return svg(s, `<path d="M0 ${h}H${s}" stroke="${color}" stroke-width="${f(Math.max(1, s / 18))}"/>`);
    if (name === 'halftone') return svg(s, `<g fill="${color}"><circle cx="${h}" cy="${h}" r="${f(s * .24)}"/>${[[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${f(s * .24)}"/>`).join('')}</g>`);
    if (name === 'leopard') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="60" height="60"><g fill="none" stroke="${color}" stroke-width="4.500" stroke-linecap="round"><path d="M8 14Q8 6 16 7M20 12Q21 18 14 19M34 8Q42 3 47 10M46 16Q40 20 35 15M26 30Q24 38 32 40M38 36Q39 28 31 27M50 36Q57 34 56 42M50 48Q45 45 46 41M10 42Q3 40 6 33M15 35Q19 40 15 45M22 54Q28 48 34 54M54 24L56 26M4 56L6 54M42 55L44 57"/></g></svg>`;
};
export function textureOf({ art, size, gap, color, opacity, isFaint }: Pattern & Sized): Skin['texture'] {
    const own = (BLOCKS as readonly string[]).includes(art), step = own ? size : size + gap;
    const inner = own ? block(art, size, tint(color))! : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(step)} ${f(step)}">${[[.25, .25, -12], [.75, .75, 12]].map(([x, y, turn]) => `<g transform="translate(${f(step * x)} ${f(step * y)}) rotate(${turn}) scale(${f(size / 80)}) translate(-20 -20)">${isOwnPicture(art) ? `<image href="${art}" width="40" height="40"/>` : artOf(art, color)}</g>`).join('')}</svg>`;
    return { size: step, svg: inner.replace(/(<svg\b[^>]*)>/, `$1 opacity="${f(opacity / (isFaint ? 800 : 100))}">`) };
}
