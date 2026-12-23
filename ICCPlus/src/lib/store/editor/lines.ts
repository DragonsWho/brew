// The lines of a frame as one SVG without a size of its own: it is laid out like a page, in px and percents, so it fits a card of any
// size with no seams. What has a pattern (rope, waves, drips) is drawn as real shapes, never as repeated tiles: those left hairlines.
import { beadOf, lighter, mark, nest, SIDES, tint, type Line } from './pieces';
import type { Skin } from './skin';

export type Corner = NonNullable<Skin['corner']>;
export type Point = [number, number];
type Side = (typeof SIDES)[number];

const f = (n: number) => +n.toFixed(2);
const lengths = (points: Point[]) => points.map((p, i) => (i ? Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0));
const lengthOf = (points: Point[]) => lengths(points).reduce((x, y) => x + y, 0);
const pathOf = (points: Point[]) => `M${points.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}`;
const arc = (n: number, at: (turn: number) => Point) => Array.from({ length: n + 1 }, (_, i) => at(Math.PI / 2 * i / n));

/** How far below the upper edge of the element the card begins beside its tab. */
export const shoulder = ({ shape, size }: Corner) => (shape === 'tab' ? size : 0);
/** Corner 0 … 3, clockwise from the upper left, of a line `a` px inside a card of this shape: from the upright side to the level one, in px
 *  from these two sides. The four are alike but for the last shapes. */
export function cornerPath({ shape, size: s }: Corner, a: number, corner = 0): Point[] {
    if (shape === 'fold') return corner === 1 ? cornerPath({ shape: 'cut', size: s }, a) : [[a, a]];
    if (shape === 'arch') return corner < 2 && s ? arc(16, (t) => [a + Math.max(0, s * 1.5 - a) * (1 - Math.cos(t)), a + Math.max(0, s - a) * (1 - Math.sin(t))]) : [[a, a]];
    if (shape === 'tab' && s) {
        if (corner === 1) return [[a, s + a]];
        if (corner) return [[a, a]];
        // Up the side, along the tab, down its slope.
        const wide = 40 + s * 2, m = s * .7, long = Math.hypot(m, s), start = wide - a * s / long, x = (y: number) => start + m * (y - a * m / long) / s, r = Math.max(0, Math.min(6, s / 2) - a);
        return [...(r ? arc(5, (t) => [a + r * (1 - Math.cos(t)), a + r * (1 - Math.sin(t))]) : [[a, a] as Point]), [x(a), a], [x(s + a), s + a]];
    }
    if (shape === 'cut' && s) { const n = s + a * (Math.SQRT2 - 1); return [[a, n], [n, a]]; }
    if (shape === 'step' && s) return [[a, s + a], [s / 2 + a, s + a], [s / 2 + a, s / 2 + a], [s + a, s / 2 + a], [s + a, a]];
    if (shape === 'scoop' && s + a > Math.abs(a)) {
        const r = s + a, from = Math.asin(a / r), to = Math.PI / 2 - from;
        return Array.from({ length: 13 }, (_, i) => { const t = from + (to - from) * i / 12; return [r * Math.sin(t), r * Math.cos(t)]; });
    }
    const r = shape === 'round' ? Math.max(0, s - a) : 0;
    return r ? arc(12, (t) => [a + r * (1 - Math.cos(t)), a + r * (1 - Math.sin(t))]) : [[a, a]];
}
/** `n` points spread evenly over a line, half a step from its ends: so a row of them goes on over the seams of the frame. */
function spread(points: Point[], n: number): Point[] {
    const whole = lengthOf(points);
    return Array.from({ length: n }, (_, i) => along(points, whole * (i + .5) / n));
}
function along(points: Point[], left: number): Point {
    const steps = lengths(points);
    let at = 1;
    while (at < points.length - 1 && left > steps[at]) left -= steps[at++];
    const share = steps[at] ? left / steps[at] : 0, [a, b] = [points[at - 1], points[at]];
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
}

const HANGING = ['drips', 'icicles'];
const PATTERNED = ['rope', 'stripe', 'zigzag', 'wave', 'barbed', ...HANGING];
/** How far a line stands out over the edge it lies on. */
export const reachOf = (line: Line) => Math.max(Math.abs(line.x ?? 0), Math.abs(line.y ?? 0)) + (HANGING.includes(line.style) ? (sidesOf(line).includes('bottom') ? line.width : 0)
    : line.style === 'lace' ? line.width * 1.1 : line.width / 2 + (line.style === 'pencil' ? 6 : 0));
export const sidesOf = (line: Line): readonly Side[] => (line.sides?.length ? line.sides : HANGING.includes(line.style) ? ['top'] : SIDES);

/** What is put at a corner, in the px of `cornerPath`. */
const PLACE = ['', 'x="100%"', 'x="100%" y="100%"', 'y="100%"'], FLIP = ['', '-1 1', '-1 -1', '1 -1'];
const put = (inner: string, corner: number) => (corner ? nest(`<g transform="scale(${FLIP[corner]})">${inner}</g>`, PLACE[corner]) : inner);

/** A row of beads: what it needs, and the row itself from `s` px after the one end to `e` px before the other. The last bead rarely fits: it fades. */
function beadStrips(i: number, wide: number, step: number, isDown: boolean) {
    const id = (isDown ? 'v' : 'h') + i, axis = isDown ? 'y' : 'x', [w, h] = isDown ? [wide, step] : [step, wide];
    /** width / height, along the row and across it. */
    const size = (long: string, thick: string) => (isDown ? `width="${thick}" height="${long}"` : `width="${long}" height="${thick}"`);
    const defs = `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${f(w)}" height="${f(h)}"><use href="#b${i}" x="${f((w - wide) / 2)}" y="${f((h - wide) / 2)}"/></pattern>`
        + `<linearGradient id="${id}g" x2="${isDown ? 0 : 1}" y2="${isDown ? 1 : 0}"><stop stop-color="#fff"/><stop offset="1"/></linearGradient>`
        + `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><svg ${axis}="${f(-step)}" width="100%" height="100%"><rect width="100%" height="100%" fill="#fff"/></svg><svg ${axis}="100%" overflow="visible"><rect ${axis}="${f(-step)}" ${size(String(f(step)), '100%')} fill="url(#${id}g)"/></svg></mask>`;
    // Three svgs in each other: moved in by one corner, cut at the other, moved back to where the row begins.
    const row = (s: number, e: number) => `<svg ${axis}="${f(s)}" ${size('100%', String(f(wide)))} overflow="hidden"><svg ${axis}="${f(-s - e)}" width="100%" height="100%" overflow="hidden"><g mask="url(#${id}m)"><svg ${axis}="${f(s + e)}" width="100%" height="100%"><rect width="100%" height="100%" fill="url(#${id})"/></svg></g></svg></svg>`;
    return { defs, row };
}

/** u px along a line, v px across it (inwards) -> a point of the drawing. */
type Bend = (u: number, v: number) => Point;
/** A line with a pattern, `width` high in all. */
type Weave = {
    period: number;
    /** It leans one way all around the card; else the two halves of a side mirror each other and meet in its middle. */
    isLeaning?: boolean;
    /** The part of it from u to u, bent along a corner or straight. */
    draw: (bend: Bend, from: number, to: number) => string;
    /** What is put along the sides besides, as lines with dashes. */
    dashes?: { lean: number; extra: string }[];
    /** Nothing may stand out of its band. */
    isCut?: boolean;
};
const shape = (points: Point[], extra: string) => `<path d="${pathOf(points)}Z" ${extra}/>`;
const stroke = (points: Point[], width: number, color: string, extra = '') => `<path d="${pathOf(points)}" fill="none" stroke="${color}" stroke-width="${f(width)}" ${extra}/>`;
const range = (from: number, to: number, step: number) => { const n = Math.max(1, Math.round((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n); };
/** The band between two distances from the middle of the line. */
const band = (bend: Bend, from: number, to: number, low: number, high: number, step: number): Point[] => { const all = range(from, to, step); return [...all.map((u) => bend(u, low)), ...all.toReversed().map((u) => bend(u, high))]; };

function weaveOf(line: Line): Weave {
    const w = line.width, h = w / 2, color = tint(line.color), dark = lighter(line.color, -.22), light = lighter(line.color, .14);
    if (line.style === 'stripe') {
        const period = w * 1.7, half = period / 2;
        return { period, isLeaning: true, isCut: true, draw: (bend, from, to) => (line.second ? shape(band(bend, from - 1, to + 1, -h, h, w / 3), `fill="${tint(line.second)}"`) : '') + `<g fill="${color}">` + range(from - period, to, period).map((u) => {
            const edge = (at: number) => [-h, 0, h].map((v) => bend(at + (h - v) * .9, v)), across = (v: number, ends: number[]) => ends.map((x) => bend(u + half * x + (h - v) * .9, v));
            return `<path d="${pathOf([...edge(u), ...across(h, [.33, .67]), ...edge(u + half).toReversed(), ...across(-h, [.67, .33])])}Z"/>`;
        }).join('') + '</g>' };
    }
    if (line.style === 'rope') {
        const period = w * .62, strand = (u: number): Point[] => Array.from({ length: 14 }, (_, i) => {
            const t = i / 14 * 2 * Math.PI, v = -Math.cos(t);
            return [u + v * w * -.42 + Math.sin(t) * w * .3, v * h * .94];
        });
        return { period, isLeaning: true, draw: (bend, from, to) => shape(band(bend, from, to, -h * .7, h * .7, w / 3), `fill="${dark}"`) + `<g fill="${color}" stroke="${dark}" stroke-width="${f(w * .09)}">` + range(from + period / 2, to - period / 2, period).map((u) => shape(strand(u).map((p) => bend(...p)), '')).join('') + '</g>'
            + `<g fill="none" stroke="${light}" stroke-width="${f(w * .1)}" stroke-linecap="round">` + range(from + period / 2, to - period / 2, period).map((u) => `<path d="${pathOf([bend(u + w * .14, -h * .55), bend(u - w * .1, h * .1)])}"/>`).join('') + '</g>' };
    }
    if (line.style === 'barbed') {
        const period = w * 2.4, turn = period / 3, wire = (sign: number, bend: Bend, from: number, to: number) => stroke(range(from - .5, to + .5, turn / 6).map((u) => bend(u, sign * w * .09 * Math.sin(2 * Math.PI * u / turn))), Math.max(.8, w * .1), color, 'stroke-linejoin="round"');
        const barb = (bend: Bend, u: number) => [stroke([bend(u - w * .32, -h), bend(u + w * .32, h)], w * .11, color), stroke([bend(u + w * .32, -h), bend(u - w * .32, h)], w * .11, color), stroke([bend(u - w * .15, 0), bend(u + w * .15, 0)], w * .4, dark), stroke([bend(u - w * .1, 0), bend(u + w * .1, 0)], w * .3, color)].join('');
        // One barb at a corner. Those of the sides are dashes that lean both ways, for a drawing of one would be cut in two in the middle.
        const dash = (thick: number, long: number, lean: number, paint: string) => ({ lean, extra: `stroke="${paint}" stroke-width="${f(w * thick)}" stroke-dasharray="${f(w * long)} ${f(period - w * long)}" stroke-dashoffset="${f(w * long / 2 - period / 2)}"` });
        return { period, dashes: [dash(1, .13, 33, color), dash(1, .13, -33, color), dash(.4, .3, 0, dark), dash(.3, .2, 0, color)], draw: (bend, from, to) => wire(1, bend, from, to) + wire(-1, bend, from, to) + (to - from === period && !from ? '' : barb(bend, (from + to) / 2)) };
    }
    const isWave = line.style === 'wave', period = w * (isWave ? 2.2 : 1.5), thick = w * (isWave ? .3 : .28), high = h - thick * (isWave ? .5 : .7);
    const at = (u: number) => { const t = (u / period % 1 + 1) % 1; return isWave ? Math.sin(2 * Math.PI * t) : t < .25 ? t * 4 : t < .75 ? 2 - t * 4 : t * 4 - 4; };
    return { period, draw: (bend, from, to) => {
        const knots = isWave ? range(from - .4, to + .4, period / 10) : [from - .4, ...range(Math.ceil((from / period - .25) * 2) / 2 * period + period / 4, Math.floor((to / period - .25) * 2) / 2 * period + period / 4, period / 2), to + .4];
        return stroke(knots.map((u) => bend(u, high * at(u))), thick, color, `stroke-linejoin="${isWave ? 'round' : 'miter'}"`);
    } };
}
/** Drops of a hanging line: where, how long, in widths of the line. */
const DROPS = [[.42, 1], [1.02, .42], [1.85, .74], [2.5, .3], [3.05, .56]], DROPS_LONG = 3.55, FILM = .3;
/** The lower edge of drops from u = 0 to one period, below a film `film` px thick. */
function hang(w: number, film: number, isIce: boolean): string {
    const more = w - film;
    return DROPS.map(([at, long]) => {
        const x = at * w, y = film + more * long, r = w * .18, wide = w * .29;
        return isIce ? `L${f(x - wide)} ${f(film)}Q${f(x - wide * .25)} ${f(film + 1)} ${f(x)} ${f(y)}Q${f(x + wide * .25)} ${f(film + 1)} ${f(x + wide)} ${f(film)}`
            : `L${f(x - wide)} ${f(film)}Q${f(x - r)} ${f(film)} ${f(x - r)} ${f(Math.min(film + r, y - r))}V${f(y - r)}A${f(r)} ${f(r)} 0 0 0 ${f(x + r)} ${f(y - r)}V${f(Math.min(film + r, y - r))}Q${f(x + r)} ${f(film)} ${f(x + wide)} ${f(film)}`;
    }).join('');
}

const LONG = [1700, 3000];
/** One period of a line repeated to `long` px, each time twice as many. */
function run(id: string, period: number, content: string, long: number): string {
    let all = `<g id="${id}0">${content}</g>`, n = 0;
    for (let wide = period; wide < long; wide *= 2, n++) all += `<g id="${id}${n + 1}"><use href="#${id}${n}"/><use href="#${id}${n}" x="${f(wide)}"/></g>`;
    return all.replace(`id="${id}${n}"`, `id="${id}"`);
}

/** The lines of a frame. The picture is `out` px larger than the card at each side. */
export function linesSvg(given: (Line & { isFaint?: boolean })[], corner: Corner, least = 0): { svg: string; out: number } | undefined {
    const isFolded = corner.shape === 'fold' && corner.size > 0;
    if (!given.length && !isFolded) return;
    // A double line is two thin ones.
    const lines = given.flatMap((line): typeof given => (line.style === 'double' ? [-1, 1].map((side) => ({ ...line, style: 'solid', at: line.at + side * line.width * .34, width: line.width * .32 })) : [line]));
    const out = Math.ceil(Math.max(least, 0, ...lines.map((line) => reachOf(line) - line.at + 1)));
    const drop = shoulder(corner), isAlike = !['fold', 'arch', 'tab'].includes(corner.shape), isTicket = corner.shape === 'ticket';
    const drawn = lines.map((line, i) => {
        const on = sidesOf(line), a = line.at + out, color = tint(line.color), isHanging = HANGING.includes(line.style);
        const path = (n: number, at = line.at) => cornerPath(corner, at, n).map(([x, y]): Point => [x + out, y + out]);
        const has = [on.includes('left') && on.includes('top'), on.includes('right') && on.includes('top'), on.includes('right') && on.includes('bottom'), on.includes('left') && on.includes('bottom')];
        // The tab belongs to the side above, and so do the corners that drip.
        if (on.includes('top') && corner.shape === 'tab') has[0] = true;
        if (isHanging) has.splice(0, 4, on.includes('top'), on.includes('top'), false, false);
        const isPlain = (n: number) => path(n).length === 1;
        /** Where the corners end and the sides begin: down the upright side, along the level one. Without a corner a side goes to the edge of the card. */
        const starts = [0, 1, 2, 3].map((n) => { const p = path(n), top = n < 2 ? drop : 0; return has[n] || !isPlain(n) ? { x: Math.ceil(p.at(-1)![0] + .01), y: Math.ceil(p[0][1] + .01) } : { x: out, y: out + (corner.shape === 'tab' && n === 1 ? top : 0) }; });
        const topOf = a + drop;
        /** Corners by number; those that are alike are drawn once and mirrored. */
        const corners = (content: (n: number) => string) => {
            const all = [0, 1, 2, 3].filter((n) => has[n]);
            if (!isAlike) return all.map((n) => put(content(n), n)).join('');
            return all.map((n, k) => put(k ? `<use href="#c${i}"/>` : `<g id="c${i}">${content(n)}</g>`, n)).join('');
        };
        const wrap = (inner: string) => (line.x || line.y || line.isFaint ? `<g transform="translate(${f(line.x ?? 0)} ${f(line.y ?? 0)})"${line.isFaint ? ' opacity=".1"' : ''}>${inner}</g>` : inner);
        const sideOf = (n: number): Point[] => [[a, starts[n].y], ...path(n), [starts[n].x, path(n).at(-1)![1]]];

        if (PATTERNED.includes(line.style)) return wrap(patterned(i, line, { on, has, a, topOf, starts, path, bite: isTicket ? corner.size + line.at : 0, edge: out, isAlike }));

        /** A straight line from corner to corner; `o` px longer at both ends. */
        const level = (y: number, s: number, e: number, extra = '') => nest(`<line x1="${f(s + e)}" y1="${f(y)}" x2="100%" y2="${f(y)}"${extra}/>`, `x="${f(-e)}" width="100%"`);
        const upright = (x: number, s: number, e: number, extra = '') => nest(`<line x1="${f(x)}" y1="${f(s + e)}" x2="${f(x)}" y2="100%"${extra}/>`, `y="${f(-e)}" height="100%"`);
        const over = (n: number, o: number) => (has[n] ? o : 0);
        const sides = (o = 0, extra = '') => {
            const [tl, tr, br, bl] = starts, part: Record<Side, () => string> = {
                top: () => level(topOf, tl.x - over(0, o), tr.x - over(1, o), extra), bottom: () => nest(level(-a, bl.x - over(3, o), br.x - over(2, o), extra), 'y="100%"'),
                left: () => (isTicket ? bitten(tl.y - over(0, o), bl.y - over(3, o)) : upright(a, tl.y - over(0, o), bl.y - over(3, o), extra)),
                right: () => (isTicket ? nest(`<g transform="scale(-1 1)">${bitten(tr.y - over(1, o), br.y - over(2, o))}</g>`, 'x="100%" height="100%"') : nest(upright(-a, tr.y - over(1, o), br.y - over(2, o), extra), 'x="100%"')),
            };
            return on.map((side) => part[side]()).join('');
        };
        /** The bite in the middle of a ticket's sides, and the line on both sides of it. */
        const bitten = (s: number, e: number) => {
            const r = Math.max(1, corner.size + line.at), half = Math.sqrt(Math.max(0, r * r - line.at * line.at));
            const bite = nest(`<path d="M${f(a)} ${f(-half)}A${f(r)} ${f(r)} 0 0 1 ${f(a)} ${f(half)}"/>`, 'y="50%"');
            const above = (from: number) => nest(`<line x1="${f(a)}" y1="${f(from + half)}" x2="${f(a)}" y2="50%"/>`, `y="${f(-half)}" height="100%"`);
            return above(s) + nest(`<g transform="scale(1 -1)">${nest(above(e), 'height="100%"')}</g>`, 'y="100%"') + bite;
        };
        if (line.style === 'beads') {
            const wide = line.width, step = wide * 1.2, here = -wide / 2;
            const bead = `<g id="b${i}"><g transform="scale(${f(wide / 40 * 100) / 100})">${beadOf(line.art ?? 'heart', line.color)}</g></g>`;
            const one = ([x, y]: Point) => `<use href="#b${i}" x="${f(x - wide / 2)}" y="${f(y - wide / 2)}"/>`;
            const [across, down] = [beadStrips(i, wide, step, false), beadStrips(i, wide, step, true)], [tl, tr, br, bl] = starts, part: Record<Side, () => string> = {
                top: () => nest(across.row(tl.x, tr.x), `y="${f(topOf + here)}"`), bottom: () => nest(nest(across.row(bl.x, br.x), `y="${f(-a + here)}"`), 'y="100%"'),
                left: () => nest(down.row(tl.y, bl.y), `x="${f(a + here)}"`), right: () => nest(nest(down.row(tr.y, br.y), `x="${f(-a + here)}"`), 'x="100%"'),
            };
            return wrap(`<defs>${bead}${across.defs}${down.defs}</defs>` + corners((n) => spread(sideOf(n), Math.max(1, Math.round(lengthOf(sideOf(n)) / step))).map(one).join('')) + on.map((side) => part[side]()).join(''));
        }
        if (line.style === 'dots' || line.style === 'lace') {
            const { wide, step } = mark(line.style, line.width);
            return wrap(`<g fill="${color}" stroke="${color}" stroke-width="0">` + corners((n) => spread(sideOf(n), Math.max(1, Math.round(lengthOf(sideOf(n)) / step))).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(wide / 2)}"/>`).join(''))
                + `<g fill="none" stroke-width="${f(wide)}" stroke-linecap="round" stroke-dasharray="0 ${f(step)}" stroke-dashoffset="${f(-step / 2)}">${sides()}</g></g>`);
        }
        const pen = `<g fill="none" stroke="${color}" stroke-width="${f(line.width)}" `;
        if (line.style === 'dashes') {
            const step = line.width * 4.5, dash = (n: number) => `stroke-dasharray="${f(n * .55)} ${f(n * .45)}" stroke-dashoffset="${f(-n * .225)}"`;
            return wrap(`${pen}stroke-linecap="round">` + corners((n) => { const whole = lengthOf(sideOf(n)); return `<path d="${pathOf(sideOf(n))}" ${dash(whole / Math.max(1, Math.round(whole / step)))}/>`; }) + `<g ${dash(step)}>${sides()}</g></g>`);
        }
        if (line.style === 'pencil') {
            // Two strokes a side, neither quite straight nor quite as long as the other; they cross at the corners.
            const n = line.width, longer = Math.min(5, out);
            const twice = (dx: number, dy: number, less: number) => {
                const from = (k: number, axis: 'x' | 'y') => (isPlain(k) ? a - longer + less + (k === 1 && axis === 'y' ? drop : 0) : starts[k][axis] - 1);
                const sloped = (isUp: boolean, p: number, q: number, s: number, e: number) => (isUp ? nest(`<line y1="${f(s + e)}" x1="${f(p)}" y2="100%" x2="${f(q)}"/>`, `y="${f(-e)}" height="100%"`) : nest(`<line x1="${f(s + e)}" y1="${f(p)}" x2="100%" y2="${f(q)}"/>`, `x="${f(-e)}" width="100%"`));
                const part: Record<Side, () => string> = {
                    top: () => sloped(false, topOf + dy, topOf - dy + dx, from(0, 'x'), from(1, 'x')), bottom: () => nest(sloped(false, -a - dy, -a + dy, from(3, 'x'), from(2, 'x')), 'y="100%"'),
                    left: () => sloped(true, a - dy, a + dy, from(0, 'y'), from(3, 'y')), right: () => nest(sloped(true, -a + dy, -a - dy - dx, from(1, 'y'), from(2, 'y')), 'x="100%"'),
                };
                return on.map((side) => part[side]()).join('');
            };
            const isBare = [0, 1, 2, 3].every(isPlain);
            return wrap(`${pen}stroke-linecap="round" stroke-linejoin="round">` + corners((k) => (isPlain(k) ? '' : `<path d="${pathOf(sideOf(k))}"/>`)) + (isBare ? twice(.4 * n, .9 * n, 0) + twice(-.4 * n, -.7 * n, 3) : twice(0, .5 * n, 0) + twice(0, -.5 * n, 0)) + '</g>');
        }
        return wrap(`${pen}stroke-linejoin="miter">` + corners((n) => `<path d="${pathOf(sideOf(n))}"/>`) + sides(1) + '</g>');
    });
    if (isFolded) {
        // The corner of the paper, turned over.
        const s = corner.size, rim = lines.find((line) => line.style !== 'stripe') ?? lines[0], flap = pathOf([[out, out + s], [out + s, out + s], [out + s, out]]) + 'Z';
        drawn.push(put(`<path d="${flap}" fill="{card}"/><path d="${flap}" fill="#000" fill-opacity=".14" stroke="${rim ? tint(rim.color) : '{line}'}" stroke-width="${f(Math.min(2.5, rim?.width ?? 1.5))}" stroke-linejoin="round"/>`, 1));
    }
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${drawn.join('')}</svg>`, out };
}

/** Moves one of two ends inwards until they are whole periods apart. */
const meet = (one: { x: number; y: number }, other: { x: number; y: number }, axis: 'x' | 'y', period: number) => { const apart = ((one[axis] - other[axis]) % period + period) % period; other[axis] += apart < period / 2 ? apart : 0; one[axis] += apart < period / 2 ? 0 : period - apart; };

type Laid = { on: readonly Side[]; has: boolean[]; a: number; topOf: number; starts: { x: number; y: number }[]; path: (n: number, at?: number) => Point[]; /** Of a ticket: how far the bite in its sides is from the line on to its middle, and where the card begins. */ bite: number; edge: number; isAlike: boolean };
/** Rope, stripes, waves, wire, drips. A corner holds whole periods, so the pattern goes on into the sides without a break. */
function patterned(i: number, line: Line, { on, has, a, topOf, starts, path, bite, edge, isAlike }: Laid): string {
    const w = line.width, isDown = (side: Side) => side === 'left' || side === 'right', long = LONG[+on.some(isDown)], use = `<use href="#r${i}"`;
    /** A window: from `from` px after the one end to `to` px before the other, or with `isHalf` to `to` px before the middle. What is in it begins at `begin`. */
    const view = (inner: string, down: boolean, from: number, to: number, isHalf: boolean, across: number, begin: number) => {
        const axis = down ? 'y' : 'x', size = (n: string) => (down ? `width="${f(across)}" height="${n}"` : `width="${n}" height="${f(across)}"`), shift = -from - to;
        return `<svg ${axis}="${f(from)}" ${size('100%')} overflow="hidden"><svg ${axis}="${f(shift)}" ${size(isHalf ? '50%' : '100%')} overflow="hidden"><svg ${axis}="${f(begin - from - shift)}" overflow="visible">${inner}</svg></svg></svg>`;
    };

    if (HANGING.includes(line.style)) {
        const isIce = line.style === 'icicles', film = w * FILM, period = DROPS_LONG * w, color = tint(line.color), shine = lighter(line.color, .12);
        const gleam = (thin: number) => DROPS.filter(([, much]) => much > .45).map(([at, much]) => `M${f((at - .05) * w)} ${f(thin + w * .06)}V${f(thin + (w - thin) * much * (isIce ? .45 : .68))}`).join('');
        const tile = (thin: number) => `<path d="M-.5 0V${f(thin)}${hang(w, thin, isIce)}L${f(period + .5)} ${f(thin)}V0Z" fill="${color}"/><path d="${gleam(thin)}" fill="none" stroke="${shine}" stroke-width="${f(w * .07)}" stroke-linecap="round"/>`;
        let all = '', defs = '';
        const row = (id: string, s: number, y: number) => view(`<use href="#${id}" y="${f(y)}"/>`, false, s, 0, true, y + w + 2, s);
        if (on.includes('top')) {
            defs += run('r' + i, period, tile(film), LONG[0]);
            const ends = [0, 1].map((n) => ({ x: Math.max(path(n).at(-1)![0], path(n, line.at + film).at(-1)![0]) + 1, y: 0 }));
            meet(ends[0], ends[1], 'x', period);
            // The film once more from end to end: its two halves would show where they meet.
            all += nest(`<line x1="${f(ends[0].x + ends[1].x - 1)}" y1="${f(topOf + film / 2)}" x2="100%" y2="${f(topOf + film / 2)}" stroke="${color}" stroke-width="${f(film)}"/>`, `x="${f(1 - ends[1].x)}" width="100%"`);
            all += [0, 1].map((n) => {
                // The film goes around the corner and ends in a drop down the side.
                const outer = path(n), inner = path(n, line.at + film), { x } = ends[n], y = Math.max(outer[0][1], inner[0][1]) + w * .3, tip = isIce ? `L${f(a + film * .4)} ${f(y + w * .45)}L` : `A${f(film / 2)} ${f(film / 2)} 0 0 1 `;
                return put(`<path d="${pathOf([[a, y], ...outer, [x + 1, outer.at(-1)![1]], [x + 1, inner.at(-1)![1]], ...inner.toReversed(), [a + film, y]])}${tip}${f(a)} ${f(y)}Z" fill="${color}"/>` + row('r' + i, x, topOf), n);
            }).join('');
        }
        if (on.includes('bottom')) {
            defs += run('q' + i, period, tile(0.01), LONG[0]);
            // Below the card, and hanging down there too: not turned over.
            all += [3, 2].map((n) => { const inner = nest(row('q' + i, starts[n].x, 0), `y="${f(-a)}"`); return nest(n === 2 ? `<g transform="scale(-1 1)">${inner}</g>` : inner, n === 2 ? 'x="100%" y="100%"' : 'y="100%"'); }).join('');
        }
        return `<defs>${defs}</defs>${all}`;
    }

    const weave = weaveOf(line), { period } = weave, h = w / 2;
    const cut = (id: string, points: Point[], inner: string) => (weave.isCut ? `<clipPath id="${id}">${shape(points, '')}</clipPath><g clip-path="url(#${id})">${inner}</g>` : inner);
    /** The line along a corner or a bite, `core` px of it with a straight end at both sides. The ends grow until whole periods fit; a mirrored
     *  line needs one more half, for it comes in from both sides alike. `down`: the last end goes down, not to the right. */
    const fit = (id: string, core: (v: number) => Point[], isBite: boolean, isBack: boolean, ends?: { x: number; y: number }) => {
        const last = isBite ? 1 : 0, sign = isBite ? -1 : 1, all = [-h, 0, h].map(core), lead = w * (weave.isLeaning ? .35 : .2);
        const first = ends?.y ?? Math.max(...all.map((p) => sign * p[0][1])) + lead, second = ends?.x ?? Math.max(...all.map((p) => p.at(-1)![last])) + lead;
        const curveOf = (v: number, more: number): Point[] => { const p = core(v), end = p.at(-1)!; return [[p[0][0], sign * (first + more)], ...p, isBite ? [end[0], second + more] : [second + more, end[1]]]; };
        const least = lengthOf(curveOf(0, 0)), part = line.style === 'barbed' ? period / 3 : period;
        const up = ends ? Math.round : Math.ceil, total = weave.isLeaning ? Math.max(1, up(least / period)) * period : (up(least / part - .5) + .5) * part, more = ends ? 0 : (total - least) / 2, known = new Map<number, Point[]>();
        const curve = (v: number) => { const key = f(v); if (!known.has(key)) known.set(key, curveOf(v, more)); return known.get(key)!; };
        const bend: Bend = (u, v) => {
            const p = curve(v), at = isBack ? total - u : u, end = p.at(-1)!;
            if (at < 0) return [p[0][0], p[0][1] - sign * at];
            if (at > total) return isBite ? [end[0], end[1] + at - total] : [end[0] + at - total, end[1]];
            return along(p, lengthOf(p) * at / total);
        };
        const late = weave.isLeaning ? 0 : part / 2;
        return { x: second + more, y: first + more, drawing: cut(id, [...curve(-h), ...curve(h).toReversed()], weave.draw((u, v) => bend(u - late, v), late, total + late)) };
    };
    // Around the card clockwise: at the second and the last corner that is from the level side to the upright one.
    const bend = (n: number, ends?: { x: number; y: number }) => (has[n] ? fit(`k${i}${isAlike ? n % 2 : n}`, (v) => path(n, line.at + v), false, !!weave.isLeaning && n % 2 === 1, ends) : { ...starts[n], drawing: '' });
    let bent = [0, 1, 2, 3].map((n) => bend(n));
    if (!isAlike && !weave.isLeaning) {
        // Two halves meet in the middle of a side only if they begin whole periods apart; the corners stretch a little for it.
        const ends = bent.map(({ x, y }) => ({ x, y }));
        for (const [n, m, axis] of [[0, 1, 'x'], [3, 2, 'x'], [0, 3, 'y'], [1, 2, 'y']] as const) meet(ends[n], ends[m], axis, period);
        bent = [0, 1, 2, 3].map((n) => bend(n, ends[n]));
    }
    const bitten = bite ? fit(`k${i}t`, (v) => { const r = Math.max(1, bite + v), x = line.at + v, turn = Math.acos(Math.max(-1, Math.min(1, x / r))); return Array.from({ length: 17 }, (_, k) => { const t = turn * (k / 8 - 1); return [edge + r * Math.cos(t), r * Math.sin(t)]; }); }, true, false) : undefined;
    const lay = (n: number, down: boolean, s: number, e: number, isHalf: boolean) => {
        const y = down || n > 1 ? a : topOf, lead = !has[n] ? 0 : !weave.isLeaning ? .4 : weave.isCut ? 1 : w * .5;
        return put(view(down ? `${use} transform="matrix(0 1 1 0 ${f(y)} 0)"/>` : `${use} y="${f(y)}"/>`, down, s - lead, e, isHalf, y + w, s), n);
    };
    const [tl, tr, br, bl] = bent, toMiddle = bitten ? bitten.y - 1 : -.5, hole = (inner: string) => (bitten ? nest(inner, 'y="50%"') : '');
    /** A side in two halves that mirror each other, or in one from end to end. */
    const halves = (n: number, m: number, down: boolean) => lay(n, down, bent[n][down ? 'y' : 'x'], down ? toMiddle : -.5, true) + lay(m, down, bent[m][down ? 'y' : 'x'], down ? toMiddle : -.5, true);
    const whole = (n: number, down: boolean, s: number, e: number) => lay(n, down, s, e - (weave.isCut ? 1 : w * .5), false);
    const dashed = (n: number, down: boolean, s: number, e: number) => put((weave.dashes ?? []).map(({ lean, extra }) => (down
        ? nest(`<g transform="skewY(${lean})"><line y1="${f(s + e)}" y2="100%" ${extra}/></g>`, `x="${f(a)}" y="${f(-e)}" height="100%"`) : nest(`<g transform="skewX(${lean})"><line x1="${f(s + e)}" x2="100%" ${extra}/></g>`, `x="${f(-e)}" y="${f(n > 1 ? a : topOf)}" width="100%"`))).join(''), n);
    const isWhole = !!weave.isLeaning, part: Record<Side, () => string> = {
        top: () => (isWhole ? whole(0, false, tl.x, tr.x) : halves(0, 1, false) + dashed(0, false, tl.x, tr.x)), bottom: () => (isWhole ? whole(2, false, br.x, bl.x) : halves(3, 2, false) + dashed(3, false, bl.x, br.x)),
        right: () => (isWhole && !bitten ? whole(1, true, tr.y, br.y) : halves(1, 2, true) + (bitten ? '' : dashed(1, true, tr.y, br.y))) + (bitten ? nest(`<g transform="scale(-1 1)"><use href="#t${i}"/></g>`, 'x="100%" y="50%"') : ''),
        left: () => (isWhole && !bitten ? whole(3, true, bl.y, tl.y) : halves(0, 3, true) + (bitten ? '' : dashed(0, true, tl.y, bl.y))) + hole(`<use href="#t${i}"/>`),
    };
    const defs = `<defs>${run('r' + i, period, weave.draw((u, v) => [u, v], 0, period), long)}${bitten ? `<g id="t${i}">${bitten.drawing}</g>` : ''}</defs>`;
    return defs + on.map((side) => part[side]()).join('') + bent.map((one, n) => {
        const same = bent.findIndex(({ drawing }) => drawing === one.drawing);
        return one.drawing && put(same < n ? `<use href="#e${i}${same}"/>` : `<g id="e${i}${n}">${one.drawing}</g>`, n);
    }).join('');
}
