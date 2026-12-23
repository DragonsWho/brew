// A frame built of pieces: lines that follow the shape of the card, stickers at its edges, a sprinkle of them, a pattern on it.
// Pieces are data in the skin; `assemble` turns them into what skin.ts draws: a frame in nine parts, ornaments, a texture.
import { hexFrom, lchOf } from './color';
import type { Frame, Ornament, Skin } from './skin';
import { ARTS } from './stickers';

export const STYLES = ['solid', 'dashes', 'dots', 'lace', 'beads', 'pencil'] as const;
export const COLORS = ['line', 'second', 'glow', 'accent', 'card', 'page', 'title'] as const;
export const BLOCKS = ['stripes', 'checks', 'grid', 'dots', 'leopard', 'scales'] as const;
export const DANCES = ['none', 'beat', 'wiggle', 'twinkle', 'spin'] as const;
/** A name of COLORS, which follows the palette and the state of the card, or #rrggbb. */
export type Tint = string;
type Whens = NonNullable<Ornament['when']>;

/** All lengths are px. */
export type Line = { kind: 'line'; style: (typeof STYLES)[number]; /** Of beads: a name of ARTS. */ art?: string; /** From the edge of the card inwards; less than 0: outside. */ at: number; width: number; color: Tint };
export type Sticker = { kind: 'sticker'; /** A name of ARTS, `text:` and a sign or an emoji, or a small picture as data. */ art: string; at: Ornament['at'][]; size: number; x?: number; y?: number; turn?: number; color: Tint; /** A border around it, px. */ edge?: number; edgeColor?: Tint; /** Not mirrored at the other side. */ isSame?: boolean; when?: Whens; dance?: (typeof DANCES)[number] };
export type Sprinkle = { kind: 'sprinkle'; arts: string[]; colors: Tint[]; count: number; size: number; edge?: number; edgeColor?: Tint; seed: number; when?: Whens; dance?: (typeof DANCES)[number] };
export type Pattern = { kind: 'pattern'; art: string; size: number; gap: number; color: Tint; /** Percent. */ opacity: number };
export type Piece = Line | Sticker | Sprinkle | Pattern;

const f = (n: number) => +n.toFixed(2);
const braces: Record<string, string> = { line: '{line}', second: '{line2}', glow: '{glow}', accent: '{accent}', card: '{card}', page: '{page}', title: '{title}' };
export const tint = (color: Tint) => braces[color] ?? color;
const lighter = (color: Tint, by: number) => {
    if (!color.startsWith('#')) return by > 0 ? '{glow}' : '{card}';
    const [l, c, h] = lchOf(color);
    return hexFrom([Math.max(0, Math.min(1, l + by)), c, h]);
};
type Corner = NonNullable<Skin['corner']>;
type Point = [number, number];

/** The upper left corner of a line `a` px inside a card of this shape, from the left side to the top one. */
function cornerPath({ shape, size: s }: Corner, a: number): Point[] {
    if (shape === 'cut' && s) { const n = s + a * (Math.SQRT2 - 1); return [[a, n], [n, a]]; }
    if (shape === 'step' && s) return [[a, s + a], [s / 2 + a, s + a], [s / 2 + a, s / 2 + a], [s + a, s / 2 + a], [s + a, a]];
    if (shape === 'scoop' && s + a > Math.abs(a)) {
        const r = s + a, from = Math.asin(a / r), to = Math.PI / 2 - from;
        return Array.from({ length: 13 }, (_, i) => { const t = from + (to - from) * i / 12; return [r * Math.sin(t), r * Math.cos(t)]; });
    }
    const r = shape === 'round' ? Math.max(0, s - a) : 0;
    if (!r) return [[a, a]];
    return Array.from({ length: 13 }, (_, i) => { const t = Math.PI / 2 * i / 12; return [a + r * (1 - Math.cos(t)), a + r * (1 - Math.sin(t))] as Point; });
}
const lengths = (points: Point[]) => points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
/** `n` points spread evenly over a line, half a step from its ends: so a row of them goes on over the seams of the frame. */
function spread(points: Point[], n: number): Point[] {
    const steps = lengths(points), whole = steps.reduce((x, y) => x + y, 0);
    return Array.from({ length: n }, (_, i) => {
        let left = whole * (i + .5) / n, at = 1;
        while (at < points.length - 1 && left > steps[at]) left -= steps[at++];
        const share = steps[at] ? left / steps[at] : 0, [a, b] = [points[at - 1], points[at]];
        return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    });
}
const reachOf = (line: Line) => (line.style === 'lace' ? line.width * 1.1 : line.width / 2 + (line.style === 'pencil' ? 6 : 0));

/** The lines, and a drawing of one's own under them, as one frame in nine parts. */
function frameOf(lines: Line[], corner: Corner, drawing?: Frame): Frame | undefined {
    if (!lines.length) return drawing;
    // One px more than needed: what touches the edge of the picture shows at the other end of a repeated part.
    const out = Math.ceil(Math.max(0, drawing?.out ?? 0, ...lines.map((line) => reachOf(line) - line.at + 1)));
    const w = Math.max(14, drawing?.width ?? 0, ...lines.map((line) => Math.ceil(cornerPath(corner, line.at)[0][1] + out + line.width + 2)));
    const isTicket = corner.shape === 'ticket', far = 3 * w;
    const shape = (line: Line) => {
        const color = tint(line.color), path = cornerPath(corner, line.at).map(([x, y]): Point => [x + out, y + out]), a = line.at + out;
        const side: Point[] = [[a, w], ...path, [w, a]], d = (points: Point[]) => `M${points.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}`;
        const step = line.style === 'dashes' ? line.width * 4.5 : line.style === 'lace' ? line.width * 1.9 : line.style === 'dots' ? line.width * 2.4 : line.width * 1.15;
        const long = lengths(side).reduce((x, y) => x + y, 0), many = Math.max(2, Math.round(long / step)), some = Math.max(1, Math.round(w / step));
        const edges: Point[][] = [[[w, a], [2 * w, a]], [[w, far - a], [2 * w, far - a]], ...(isTicket ? [] : [[[a, w], [a, 2 * w]], [[far - a, w], [far - a, 2 * w]]] as Point[][])];
        if (line.style === 'dots' || line.style === 'lace' || line.style === 'beads') {
            const mark = line.style === 'beads' ? undefined : line.style === 'lace' ? (p: Point) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(line.width * 1.1)}"/>` : (p: Point) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(line.width / 2)}"/>`;
            const bead = (p: Point) => `<g transform="translate(${f(p[0] - line.width / 2)} ${f(p[1] - line.width / 2)}) scale(${f(line.width / 40)})">${artOf(line.art ?? 'heart', line.color)}</g>`;
            const put = mark ?? bead;
            // Lace overlaps itself, so beyond each end stands one more.
            const long2 = ([p, q]: Point[]): Point[] => { const n = [(q[0] - p[0]) / some, (q[1] - p[1]) / some]; return [[p[0] - n[0], p[1] - n[1]], [q[0] + n[0], q[1] + n[1]]]; };
            const along = edges.flatMap((edge) => (line.style === 'lace' ? spread(long2(edge), some + 2) : spread(edge, some)));
            return { edges: `<g fill="${color}">${along.map(put).join('')}</g>`, corner: `<g fill="${color}">${spread(side, many).map(put).join('')}</g>` };
        }
        if (line.style === 'pencil') {
            // Two hands' strokes that wander, meet at the seams, and shoot past the corner.
            const wander = (points: Point[], by: number): Point[] => spread(points, 9).map(([x, y], i) => { const n = Math.sin(i * 2.1 + by * 5) * line.width * .35; return [x + n, y - n]; });
            const passing: Point[] = path.length === 1 ? [[a, w], [a + 1, w / 2], [a - 1.5, a - 5]] : side;
            const strokes = path.length === 1 ? [passing, passing.map(([x, y]): Point => [y, x])] : [[side[0], ...wander(side, 1), side.at(-1)!], [side[0], ...wander(side, 2), side.at(-1)!]];
            const wavy = ([p, q]: Point[]) => { const isFlat = p[1] === q[1], n = line.width * .7; return isFlat ? `M${f(p[0])} ${f(p[1])}Q${f(p[0] + w * .25)} ${f(p[1] - n)} ${f(p[0] + w / 2)} ${f(p[1])}T${f(q[0])} ${f(q[1])}` : `M${f(p[0])} ${f(p[1])}Q${f(p[0] - n)} ${f(p[1] + w * .25)} ${f(p[0])} ${f(p[1] + w / 2)}T${f(q[0])} ${f(q[1])}`; };
            const pen = `fill="none" stroke="${color}" stroke-width="${f(line.width)}" stroke-linecap="round" stroke-linejoin="round"`;
            return { edges: `<path ${pen} d="${edges.map(wavy).join('')}"/>`, corner: `<path ${pen} d="${strokes.map(d).join('')}"/>` };
        }
        const dash = (count: number) => (line.style === 'dashes' ? ` pathLength="${count}" stroke-dasharray=".6 .4" stroke-dashoffset="-.2" stroke-linecap="round"` : '');
        const pen = `fill="none" stroke="${color}" stroke-width="${f(line.width)}"`;
        // Corner and side overlap by a px, or a hairline would show between them.
        const over = ([p, q]: Point[]): Point[] => (p[1] === q[1] ? [[p[0] - 1, p[1]], [q[0] + 1, q[1]]] : [[p[0], p[1] - 1], [q[0], q[1] + 1]]);
        return { edges: line.style === 'dashes' ? edges.map((edge) => `<path ${pen}${dash(some)} d="${d(edge)}"/>`).join('') : `<path ${pen} d="${edges.map(over).map(d).join('')}"/>`, corner: `<path ${pen} stroke-linejoin="miter"${dash(many)} d="${d(isTicket ? [[a, w * .8], ...side.slice(1)] : side)}"/>` };
    };
    // Every line has its corners and sides together, so one lies wholly over another.
    const drawn = lines.map(shape).map(({ edges, corner }, i) => `${edges}<g id="c${i}">${corner}</g>${[`-1 0 0 1 ${far} 0`, `1 0 0 -1 0 ${far}`, `-1 0 0 -1 ${far} ${far}`].map((m) => `<use href="#c${i}" transform="matrix(${m})"/>`).join('')}`);
    const own = (svg: string) => svg.replace(/<svg\b[^>]*>/, (tag) => `<svg xmlns="http://www.w3.org/2000/svg" x="0" y="0" width="${far}" height="${far}" viewBox="${/viewBox=["']([^"']+)/.exec(tag)?.[1] ?? '0 0 300 300'}" fill="none">`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${far} ${far}" width="${far}" height="${far}">${drawing ? own(drawing.svg) : ''}${drawn.join('')}</svg>`;
    return { svg, width: w, out, isRepeated: lines.some((line) => ['dashes', 'dots', 'lace', 'beads'].includes(line.style)) };
}

/** What is inside the SVG of a sticker. */
export function artOf(name: string, color: Tint, edge = 0, edgeColor: Tint = 'card'): string {
    const main = tint(color), rim = tint(edgeColor);
    if (name.startsWith('text:')) return `<text x="20" y="20" font-size="30" text-anchor="middle" dominant-baseline="central" fill="${main}"${edge ? ` stroke="${rim}" stroke-width="${f(edge * 2)}" stroke-linejoin="round" paint-order="stroke"` : ''}>${name.slice(5).replace(/[<>&"]/g, '')}</text>`;
    const art = ARTS[name] ?? ARTS.heart;
    const top = (art.top ?? '').replaceAll('{light}', lighter(color, .2)).replaceAll('{dark}', color === 'card' ? '{line}' : lighter(color, -.25));
    const body = art.isLine ? `<g fill="none" stroke="${main}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${art.body}</g>` : `<g fill="${main}">${art.body}</g>`;
    const under = edge ? `<g fill="${art.isLine ? 'none' : rim}" stroke="${rim}" stroke-width="${f((art.isLine ? 2.6 : 0) + edge * 2)}" stroke-linejoin="round" stroke-linecap="round">${art.body}</g>` : '';
    return under + body + top;
}
export const isOwnPicture = (art: string) => art.startsWith('data:image/');
const DANCE: Record<string, string> = {
    beat: '<animateTransform attributeName="transform" type="scale" values="1;1.180;1;1.100;1" dur="1.200s" repeatCount="indefinite" additive="sum"/>',
    wiggle: '<animateTransform attributeName="transform" type="rotate" values="-10;10;-10" dur=".8s" repeatCount="indefinite" additive="sum"/>',
    twinkle: '<animate attributeName="opacity" values="1;.5;1" dur="1.400s" repeatCount="indefinite"/>', spin: '<animateTransform attributeName="transform" type="rotate" values="0;360" dur="6s" repeatCount="indefinite" additive="sum"/>',
};
/** A sticker as an SVG of its own; its room is a little larger than the drawing, for the edge and the turn. */
export function stickerSvg(art: string, color: Tint, { edge = 0, edgeColor, turn = 0, flip = [1, 1], dance, size = 30 }: { edge?: number; edgeColor?: Tint; turn?: number; flip?: [number, number]; dance?: string; size?: number } = {}) {
    const content = isOwnPicture(art) ? `<image href="${art}" width="40" height="40"/>` : artOf(art, color, edge * 40 / size, edgeColor);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 52 52" width="52" height="52"><g transform="translate(20 20)"><g transform="scale(${flip[0]} ${flip[1]}) rotate(${f(turn)})"><g>${DANCE[dance ?? ''] ?? ''}<g transform="translate(-20 -20)">${content}</g></g></g></g></svg>`;
}
const ROOM = 52 / 40;

/** Numbers that look like chance and are the same for the same seed. */
function dice(seed: number) {
    let n = seed * 2654435761 % 4294967296;
    return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
}
function ornamentsOf(piece: Sticker | Sprinkle): Ornament[] {
    const { edge, edgeColor, when, dance, size } = piece;
    if (piece.kind === 'sticker') return piece.at.map((at) => {
        const flip: [number, number] = piece.isSame ? [1, 1] : [at.includes('right') ? -1 : 1, at.includes('bottom') ? -1 : 1];
        // A sign or a picture is turned with its corner, but never written backwards.
        const isReadable = piece.art.startsWith('text:') || isOwnPicture(piece.art);
        const svg = stickerSvg(piece.art, piece.color, { edge, edgeColor, dance, size, flip: isReadable ? [1, 1] : flip, turn: (piece.turn ?? 0) * (isReadable ? flip[0] * flip[1] : 1) });
        // A corner piece is drawn from its edges inwards, everything else stands on the corner with its middle.
        const inwards = ARTS[piece.art]?.group === 'Corners' ? size * .35 : 0;
        return { svg, at, size: size * ROOM, x: (piece.x ?? 0) + (at.includes(' ') ? inwards : 0), y: (piece.y ?? 0) + (at.includes(' ') ? inwards : 0), when };
    });
    const roll = dice(piece.seed), corners: Ornament['at'][] = ['top left', 'top right', 'bottom right', 'bottom left'];
    // A handful of drawings, each used a few times at different sizes: they look like many and weigh little.
    const drawings = Array.from({ length: Math.min(7, Math.max(3, piece.arts.length, piece.colors.length)) }, (_, i) => stickerSvg(piece.arts[i % piece.arts.length] ?? 'heart', piece.colors[(i + Math.floor(i / piece.arts.length)) % piece.colors.length] ?? 'line', { edge, edgeColor, turn: roll() * 50 - 25, dance, size }));
    return Array.from({ length: Math.min(24, piece.count) }, (_, i) => {
        // The first ones gather at the corners, the rest go along the edges, mostly above and below.
        const big = size * (i % 3 === 0 ? 1.15 : i % 3 === 1 ? .75 : .5) * (.85 + roll() * .3), far = roll() < .5;
        const at = i < piece.count * .45 ? corners[(i + piece.seed) % 4] : (['top', 'bottom', 'top', 'bottom', 'left', 'right'] as const)[Math.floor(roll() * 6)], isCorner = at.includes(' ');
        const svg = drawings[Math.floor(roll() * drawings.length)];
        const ring = Math.floor(i / 4) * size * .8;
        return { svg, at, size: big * ROOM, when, ...(isCorner ? { x: roll() * 6 + (far ? ring : 0), y: roll() * 6 + (far ? 0 : ring * .6) } : { along: 12 + roll() * 76 }) };
    });
}

const block = (name: string, size: number, color: string): string | undefined => {
    const s = size, h = s / 2, svg = (w: number, content: string, tall = w) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(tall)}" width="${f(w)}" height="${f(tall)}">${content}</svg>`;
    if (name === 'stripes') return svg(s, `<path d="M${-h} ${h}L${h} ${-h}M0 ${s}L${s} 0M${h} ${s + h}L${s + h} ${h}" stroke="${color}" stroke-width="${f(s * .35)}"/>`);
    if (name === 'checks') return svg(s, `<path d="M0 0H${h}V${h}H0ZM${h} ${h}H${s}V${s}H${h}Z" fill="${color}"/>`);
    if (name === 'grid') return svg(s, `<path d="M0 0H${s}M0 0V${s}" stroke="${color}" stroke-width="2"/>`);
    if (name === 'dots') return svg(s, `<circle cx="${f(s / 4)}" cy="${f(s / 4)}" r="${f(s / 9)}" fill="${color}"/><circle cx="${f(s * .75)}" cy="${f(s * .75)}" r="${f(s / 9)}" fill="${color}"/>`);
    if (name === 'scales') return svg(s, `<path d="M0 0A${h} ${h} 0 0 0 ${s} 0M${-h} ${h}A${h} ${h} 0 0 0 ${h} ${h}A${h} ${h} 0 0 0 ${s + h} ${h}M0 ${s}A${h} ${h} 0 0 0 ${s} ${s}" fill="none" stroke="${color}" stroke-width="1.500"/>`);
    if (name === 'leopard') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" width="60" height="60"><g fill="none" stroke="${color}" stroke-width="4.500" stroke-linecap="round"><path d="M8 14Q8 6 16 7M20 12Q21 18 14 19M34 8Q42 3 47 10M46 16Q40 20 35 15M26 30Q24 38 32 40M38 36Q39 28 31 27M50 36Q57 34 56 42M50 48Q45 45 46 41M10 42Q3 40 6 33M15 35Q19 40 15 45M22 54Q28 48 34 54M54 24L56 26M4 56L6 54M42 55L44 57"/></g></svg>`;
};
function textureOf({ art, size, gap, color, opacity }: Pattern): Skin['texture'] {
    const own = (BLOCKS as readonly string[]).includes(art), step = own ? size : size + gap;
    const inner = own ? block(art, size, tint(color))! : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(step)} ${f(step)}">${[[.25, .25, -12], [.75, .75, 12]].map(([x, y, turn]) => `<g transform="translate(${f(step * x)} ${f(step * y)}) rotate(${turn}) scale(${f(size / 80)}) translate(-20 -20)">${isOwnPicture(art) ? `<image href="${art}" width="40" height="40"/>` : artOf(art, color)}</g>`).join('')}</svg>`;
    return { size: step, svg: inner.replace(/(<svg\b[^>]*)>/, `$1 opacity="${f(opacity / 100)}">`) };
}

/** The skin with its pieces drawn. */
export function assemble(skin: Skin): Skin {
    const { pieces, ...rest } = skin;
    if (!pieces?.length) return skin;
    const pattern = pieces.find((piece) => piece.kind === 'pattern');
    return {
        ...rest, frame: frameOf(pieces.filter((piece) => piece.kind === 'line'), skin.corner ?? { shape: 'round', size: 0 }, skin.frame),
        // CSS lays the first on top; in the list of pieces the last one is.
        ornaments: [...(skin.ornaments ?? []), ...pieces.flatMap((piece) => (piece.kind === 'sticker' || piece.kind === 'sprinkle' ? ornamentsOf(piece) : []))].reverse(),
        texture: pattern ? textureOf(pattern) : skin.texture,
    };
}
