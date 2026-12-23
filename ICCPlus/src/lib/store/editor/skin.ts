// The skin of a game: frames, ornaments and effects around the cards, drawn as SVG. It is kept in `app.editorSkin` and written out as
// plain CSS into the game's own "Custom CSS" (between two marks), so any ICC Plus 2 viewer shows it and the engine knows nothing of it.
// A card is cut to a shape (clip-path); what lies on its edge is drawn on the element around it, ::after = frame, ::before = ornaments.
import { hexFrom, lchOf, readable } from './color';
import type { Palette } from './palette';
import { cornerPath, linesSvg, reachOf, shoulder, sidesOf } from './lines';
import { isOn, ornamentsOf, ROOM, stripSvg, textureOf, type Line, type Piece, type SIZES, type Strip } from './pieces';

export const SHAPES = ['round', 'cut', 'step', 'scoop', 'ticket', 'fold', 'tab', 'arch'] as const;
export const HOVERS = ['none', 'lift', 'grow', 'glow'] as const;
export const TAKENS = ['none', 'glow', 'pulse', 'shine'] as const;
export const LOCKEDS = ['none', 'dim', 'grey'] as const;
export const PICTURES = ['none', 'fade', 'arch', 'slant', 'hexagon', 'circle', 'cut'] as const;
export const PLACES = ['top', 'top right', 'right', 'bottom right', 'bottom', 'bottom left', 'left', 'top left'] as const;
export const WHENS = ['always', 'hover', 'taken', 'locked'] as const;

/** An SVG in nine parts: the corners keep their size, the edges between them stretch. */
export type Frame = { svg: string; /** Size of a corner, px. */ width: number; /** How far it stands out of the card. */ out?: number; /** The edges repeat instead of stretching, for dashes and beads. */ isRepeated?: boolean; hover?: string; taken?: string; locked?: string };
export type Ornament = { svg: string; at: (typeof PLACES)[number]; size: number; x?: number; y?: number; /** Percent along the side, in place of its middle. */ along?: number; when?: (typeof WHENS)[number] };
export type Skin = {
    name: string;
    /** What the frame is built of (pieces.ts); `frame` and `ornaments` are drawings beside them. */
    pieces?: Piece[];
    /** More ways to build it: the cards of a row take turns. */
    variants?: Piece[][];
    /** The stickers lie a little differently from card to card. */
    isVaried?: boolean;
    /** How far a card may lean, degrees; each leans its own way. */
    tilt?: number;
    /** Colors and pictures of the cards that are taken; they take turns too. */
    fills?: string[];
    strips?: { title?: Strip; between?: Strip; bar?: Strip };
    corner?: { shape: (typeof SHAPES)[number]; size: number };
    frame?: Frame;
    /** Room between the edge of a card and what is in it, px. */
    inside?: number;
    ornaments?: Ornament[];
    /** A pattern over the color of the cards. */
    texture?: { svg: string; size: number };
    picture?: { shape: (typeof PICTURES)[number]; amount?: number };
    effects?: { hover?: (typeof HOVERS)[number]; taken?: (typeof TAKENS)[number]; locked?: (typeof LOCKEDS)[number]; /** px */ glow?: number };
    /** Around the heading of a row; under its title. */
    head?: Frame;
    divider?: { svg: string; width: number; height: number };
    /** Repeated along the upper edge of the points bar. */
    bar?: { svg: string; width: number; height: number };
    /** Colors of the lines; without them they follow the palette. */
    lines?: Partial<Lines>;
    /** For what the fields cannot say. */
    css?: string;
};
export type Lines = { usual: string; second: string; hover: string; taken: string; locked: string };
type Colors = Palette & { takenLine?: string };

const mix = (a: string, b: string, share: number) => {
    const [x, y] = [lchOf(a), lchOf(b)];
    return hexFrom([x[0] + (y[0] - x[0]) * share, x[1] + (y[1] - x[1]) * share, x[1] < .015 ? y[2] : x[2]]);
};
export function linesOf(p: Palette, own: Skin['lines'] = {}): Lines {
    const usual = own.usual ?? readable(p.border, [p.card, p.page], 2); // a quiet palette has borders one hardly sees
    return { usual, second: own.second ?? mix(usual, p.card, .45), hover: own.hover ?? p.accent, taken: own.taken ?? readable(p.accent, [p.taken, p.page], 3), locked: own.locked ?? mix(usual, p.page, .5) };
}

/** {line} {line2} {glow} {card} {page} … in an SVG are colors: {line} is the one that changes when a card is taken. */
export function paintSvg(svg: string, p: Palette, lines: Lines, state: 'usual' | 'hover' | 'taken' | 'locked' = 'usual') {
    const line = lines[state], card = state === 'taken' ? p.taken : p.card;
    const colors: Record<string, string> = { ...p, card, line, line2: state === 'usual' ? lines.second : mix(line, card, .4), glow: mix(line, '#ffffff', .35) };
    return svg.replace(/\{(\w+)\}/g, (all, name) => colors[name] ?? all);
}
export const svgUrl = (svg: string) => {
    // Single quotes need no code of three signs each; an SVG that has some already keeps its own.
    const short = (svg.includes("'") ? svg : svg.replaceAll('"', "'")).replace(/\s+/g, ' ');
    return `url("data:image/svg+xml,${short.replace(/[%#<"]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())}")`;
};
export const isMoving = (svg: string) => /<animate|<set\b|@keyframes/.test(svg);
const still = (svg: string) => svg.replace(/<(animate\w*|set)\b[^>]*(\/>|>[\s\S]*?<\/\1>)/g, '').replace(/animation[\w-]*\s*:[^;}"']*;?/g, '');

const k = (n: number) => `calc(${+n.toFixed(2)}px * var(--k))`;
/** The outline of a card: a polygon in px from its corners, so its size does not matter. */
function outline({ shape, size }: NonNullable<Skin['corner']>) {
    if (shape === 'round') return `inset(0 round ${k(size)})`;
    if (shape === 'fold' || shape === 'tab' || shape === 'arch') {
        // Corners that differ: the path of a line on the very edge.
        const from = (n: number, isFar: boolean) => (isFar ? n ? `calc(100% - ${k(n)})` : '100%' : n ? k(n) : '0');
        return `polygon(${[0, 1, 2, 3].flatMap((n) => { const path = cornerPath({ shape, size }, 0, n); return (n % 2 ? path.toReversed() : path).map(([x, y]) => `${from(x, n === 1 || n === 2)} ${from(y, n > 1)}`); }).join(', ')})`;
    }
    // One corner as steps from the side to the top, in parts of the size; the other three mirror it.
    const steps: Record<string, [number, number][]> = {
        cut: [[0, 1], [1, 0]], step: [[0, 1], [.5, 1], [.5, .5], [1, .5], [1, 0]],
        scoop: Array.from({ length: 9 }, (_, i) => [Math.sin(i * Math.PI / 16), Math.cos(i * Math.PI / 16)] as [number, number]), ticket: [[0, 0]],
    };
    const near = (n: number) => (n ? k(n * size) : '0'), far = (n: number) => (n ? `calc(100% - ${k(n * size)})` : '100%');
    const corner = steps[shape], back = corner.toReversed();
    const bite = Array.from({ length: 9 }, (_, i) => [Math.cos((i - 4) * Math.PI / 8), Math.sin((i - 4) * Math.PI / 8)]);
    const middle = (n: number) => (Math.abs(n) < .001 ? '50%' : `calc(50% + ${k(n * size)})`);
    const side = shape === 'ticket';
    return `polygon(${[
        ...corner.map(([x, y]) => `${near(x)} ${near(y)}`), ...back.map(([x, y]) => `${far(x)} ${near(y)}`),
        ...(side ? bite.map(([x, y]) => `${far(x)} ${middle(y)}`) : []),
        ...corner.map(([x, y]) => `${far(x)} ${far(y)}`), ...back.map(([x, y]) => `${near(x)} ${far(y)}`),
        ...(side ? bite.toReversed().map(([x, y]) => `${near(x)} ${middle(y)}`) : []),
    ].join(', ')})`;
}
const PICTURE: Record<string, (amount: number) => string> = {
    fade: (n) => `-webkit-mask-image: linear-gradient(#000 ${100 - n}%, transparent); mask-image: linear-gradient(#000 ${100 - n}%, transparent)`,
    arch: () => 'border-radius: 50% 50% 0 0 / 38% 38% 0 0', circle: () => 'border-radius: 50%; aspect-ratio: 1; object-fit: cover',
    slant: (n) => `clip-path: polygon(0 0, 100% 0, 100% ${100 - n}%, 0 100%)`, hexagon: () => 'clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)',
    cut: (n) => `clip-path: polygon(${n}% 0, 100% 0, 100% ${100 - n}%, ${100 - n}% 100%, 0 100%, 0 ${n}%)`,
};
export const usesAmount = (shape?: string) => ['fade', 'slant', 'cut'].includes(shape ?? '');

/** All but one piece hardly seen. */
export function lightUp(skin: Skin, version: number, piece: number): Skin {
    const sets = [skin.pieces ?? [], ...skin.variants ?? []].map((set, s) => set.map((one, i) => (s === version && i === piece ? one : { ...one, isFaint: true })));
    return { ...skin, pieces: sets[0], ...(skin.variants ? { variants: sets.slice(1) } : {}) };
}
/** The room a card needs around it, or what stands out of two neighbors meets. 10 px at least where anything does. */
export function roomFor(skin: Skin): number {
    const isBeside = (at: string) => /left|right/.test(at), out = Math.max(skin.frame?.out ?? 0, ...(skin.ornaments ?? []).map((one) => (isBeside(one.at) ? one.size / 2 - (one.x ?? 0) : 0)), ...[skin.pieces ?? [], ...skin.variants ?? []].flat().map((piece) => {
        if (!isOn(piece, 'usual') || piece.kind === 'pattern') return 0;
        if (piece.kind === 'line') return sidesOf(piece).some(isBeside) ? reachOf(piece) - piece.at : /drips|icicles/.test(piece.style) ? reachOf(piece) / 2 : 0;
        return Math.max(0, ...ornamentsOf(piece).map((one) => (isBeside(one.at) ? one.size / ROOM / 2 + (piece.edge ?? 0) - (one.x ?? 0) : 0)));
    }));
    return out > 1 ? Math.round(Math.min(18, Math.max(10, out + 1))) : 0;
}

/** Where the skin goes: by default to every card. `margin`: the room ICC leaves around a card, inside the element the frame lies on. */
export type Where = { card?: string; margin?: number; margins?: Record<string, number>; isPart?: boolean };

/** From this width a card counts as large, px. */
export const LARGE = 640;

export function skinCss(skin: Skin, p: Colors, { card = '.choice', margin = 0, margins = {}, isPart }: Where = {}): string {
    const lines = linesOf(p, skin.lines), out: string[] = [], moving: string[] = [];
    const rule = (selector: string, body: string | false | undefined, list = out) => { if (body) list.push(`${selector} { ${body} }`); };
    const box = (state = '') => `div:has(> ${card}${state})`;
    const STATE = { usual: box(), hover: `${box()}:hover`, taken: box('.choice-selected'), locked: box('.choice-disabled') };
    const image = (svg: string, state: keyof typeof STATE) => svgUrl(paintSvg(svg, p, lines, state));
    const { frame, effects = {}, picture, corner = skin.pieces?.length ? { shape: 'round' as const, size: 0 } : undefined } = skin, glow = effects.glow ?? 10;
    const sets = [skin.pieces ?? [], ...(isPart ? [] : skin.variants ?? [])], every = sets.flat();
    const pattern = every.find((piece) => piece.kind === 'pattern'), texture = pattern ? textureOf(pattern) : skin.texture;
    const own = skin.ornaments ?? [], hasLines = every.some((piece) => piece.kind === 'line') || corner?.shape === 'fold' && corner.size > 0, hasStickers = !!own.length || every.some((piece) => piece.kind === 'sticker' || piece.kind === 'sprinkle');

    rule(box(), `--k: 1; --m: ${margin}px; position: relative; isolation: isolate`);
    for (const [name, n] of Object.entries(margins)) if (n !== margin) rule(box('.' + name), `--m: ${n}px`);
    rule(card, [corner && `clip-path: ${outline(corner)}; border-radius: 0 !important`, (frame || hasLines) && 'border-color: transparent !important; box-shadow: none !important', skin.inside !== undefined && `padding: ${k(skin.inside)} !important`, corner && shoulder(corner) > 0 && `padding-top: ${k(shoulder(corner) + (skin.inside ?? 0))} !important`,
        texture && `background-image: ${svgUrl(paintSvg(still(texture.svg), p, lines))} !important; background-size: ${texture.size}px !important; background-repeat: repeat !important`].filter(Boolean).join('; '));

    // The cards of a row take turns by their number: seven places in the turn, so that no two neighbors and no two rows look alike.
    const isVaried = !isPart && (sets.length > 1 || skin.isVaried), turns = isVaried ? [0, 1, 2, 3, 4, 5, 6] : [0];
    const inTurn = (n: number, state = '') => `:nth-child(7n + ${n + 1}) > ${box(state)}`;
    const sizes = (['usual', ...(isPart ? [] : ['small', 'large'])] as (typeof SIZES)[number][]).filter((size) => size === 'usual' || every.some((piece) => isOn(piece, size) !== isOn(piece, 'usual')));
    const OF: Record<string, string> = { usual: '', small: '.choice-small', large: ':not(.choice-small)' };
    const part = (set: Piece[], size: (typeof SIZES)[number]) => set.filter((piece) => isOn(piece, size));
    /** Rules for the cards of one size; the wide ones know themselves by their room. */
    const sized = (size: string, rules: string[]) => { if (rules.length) out.push(size === 'large' ? `@container brew (min-width: ${LARGE}px) {\n${rules.join('\n')}\n}` : rules.join('\n')); };

    if (frame || hasLines) {
        // One layer for all: it is laid out at its own size and scaled as a whole, smaller on phones and larger on wide cards.
        const drawn = sets.map((set) => sizes.map((size) => linesSvg(part(set, size).filter((piece): piece is Line & Piece => piece.kind === 'line'), corner ?? { shape: 'round', size: 0 }, frame?.out)));
        const at = frame?.out ?? 0;
        // A drawing of its own is not scaled with the layer, or its nine parts come apart by a hair; only its width is.
        const by = frame ? '1' : 'var(--k)';
        rule(`${box()}::after`, `content: ""; position: absolute; z-index: 1; box-sizing: border-box; left: calc(var(--m) - var(--out) * ${by}); top: calc(var(--m) - var(--out) * ${by}); width: calc((100% - 2 * var(--m)) / ${by} + 2 * var(--out)); height: calc((100% - 2 * var(--m)) / ${by} + 2 * var(--out)); ${frame ? '' : 'transform: scale(var(--k)); transform-origin: 0 0; '}border: 1px solid transparent; background: var(--lines, none) border-box 0 0 / 100% 100% no-repeat; ${frame ? `border-image: ${image(still(frame.svg), 'usual')} 33.333% / ${k(frame.width)} ${frame.isRepeated ? 'round' : 'stretch'}; border-image-width: round(${k(frame.width)}, 1px)` : ''}; pointer-events: none`);
        // Cards that take turns often share their lines: each drawing stands there once.
        const each = [...new Set(drawn.flat().flatMap((one) => (one ? [one.svg] : [])))], plain = each.map((svg) => image(svg, 'usual'));
        const vars = (state: keyof typeof STATE) => each.flatMap((svg, n) => { const url = image(svg, state); return state !== 'usual' && url === plain[n] ? [] : [`--l${n}: ${url}`]; }).join('; ');
        // What hangs below a card keeps off the row under it, however large the card is drawn.
        const below = sets.map((set) => sizes.map((size) => Math.max(0, ...part(set, size).map((piece) => (piece.kind === 'line' && /drips|icicles/.test(piece.style) && sidesOf(piece).includes('bottom') ? piece.width - piece.at + (piece.y ?? 0) : 0))))), isHanging = below.flat().some((n) => n > 0);
        if (isHanging) rule(box(), 'margin-bottom: max(0px, calc(var(--below) * var(--k) + 5px - 2 * var(--m)))');
        const take = (s: number, z: number) => { const one = drawn[s][z]; return `--lines: ${one ? `var(--l${each.indexOf(one.svg)})` : 'none'}; --out: ${Math.max(one?.out ?? 0, frame ? at : 0)}px${isHanging ? `; --below: ${below[s][z]}px` : ''}`; };
        rule(box(), [vars('usual'), take(0, 0)].filter(Boolean).join('; '));
        sizes.forEach((size, z) => sized(size, [...(z ? [`${box(OF[size])} { ${take(0, z)} }`] : []), ...(sets.length > 1 ? turns.map((n) => `${inTurn(n, OF[size])} { ${take(n % sets.length, z)} }`) : [])]));
        for (const state of ['hover', 'taken', 'locked'] as const) {
            const svg = frame?.[state] ?? frame?.svg, isGlowing = state !== 'locked' && glow && effects[state] && ['glow', 'pulse', 'shine'].includes(effects[state]);
            const body = [svg && `border-image-source: ${image(still(svg), state)}`, isGlowing && `filter: drop-shadow(0 0 ${glow / 2}px ${lines[state]}aa)`].filter(Boolean).join('; '), colors = vars(state);
            if (state === 'hover') { if (body || colors) out.push(`@media (hover: hover) { ${colors ? `${STATE.hover} { ${colors} }` : ''} ${body ? `${STATE.hover}::after { ${body} }` : ''} }`); }
            else { rule(STATE[state], colors); rule(`${STATE[state]}::after`, body); }
        }
        if (frame) for (const state of ['usual', 'taken'] as const) if (isMoving(frame[state as 'taken'] ?? frame.svg)) rule(`${STATE[state]}::after`, `border-image-source: ${image(frame[state as 'taken'] ?? frame.svg, state)}`, moving);
    }

    if (hasStickers) {
        // Later pieces lie on top; CSS lays the first there. Every drawing stands once a state, as a variable.
        const lay = (s: number, size: (typeof SIZES)[number], twist: number) => [...own, ...part(sets[s], size).flatMap((piece) => (piece.kind === 'sticker' || piece.kind === 'sprinkle' ? ornamentsOf(piece, skin.isVaried ? twist : 0) : []))].reverse();
        const laid = sizes.map((size) => ({ size, lists: turns.map((n) => lay(n % sets.length, size, n)) })), all = laid.flatMap(({ lists }) => lists.flat());
        const reach = Math.ceil(Math.max(20, ...all.map((o) => o.size / 2 + Math.max(Math.abs(o.x ?? 0), Math.abs(o.y ?? 0) + (corner ? shoulder(corner) : 0)) * (o.along === undefined ? 1 : 0))));
        const place = (o: Ornament) => {
            const [v, h] = [/top|bottom/.exec(o.at)?.[0], /left|right/.exec(o.at)?.[0]], x = o.x ?? 0, y = (o.y ?? 0) + (v === 'top' && h !== 'left' && corner ? shoulder(corner) : 0), edge = reach - o.size / 2, middle = `calc(${+(o.along ?? 50).toFixed(1)}% + `;
            return `${h ? `${h} ${k(edge + x)}` : `left ${middle}${k(x)})`} ${v ? `${v} ${k(edge + y)}` : `top ${middle}${k(y)})`} / ${k(o.size)} ${k(o.size)} no-repeat`;
        };
        const drawings = [...new Set(all.map((o) => o.svg))], usual = drawings.map((svg) => image(still(svg), 'usual'));
        const vars = (state: keyof typeof STATE, isStill: boolean) => drawings.flatMap((svg, i) => { const url = image(isStill ? still(svg) : svg, state); return state !== 'usual' && url === usual[i] ? [] : [`--o${i}: ${url}`]; }).join('; ');
        const layer = (list: Ornament[], state: keyof typeof STATE) => list.filter((o) => (o.when ?? 'always') === 'always' || o.when === state).map((o) => `var(--o${drawings.indexOf(o.svg)}) ${place(o)}`).join(', ') || 'none';
        const away = `calc(var(--m) - ${k(reach)})`, WHEN = { hover: ':hover', taken: '.choice-selected', locked: '.choice-disabled' };
        rule(box(), vars('usual', true));
        rule(`${box()}::before`, `content: ""; position: absolute; z-index: 2; inset: ${away}; background: ${layer(laid[0].lists[0], 'usual')}; pointer-events: none`);
        for (const { size, lists } of laid) sized(size, lists.flatMap((list, n) => {
            const at = (state = '') => (n ? inTurn(n, OF[size] + state) : box(OF[size] + state)), rules = n || size !== 'usual' ? [`${at()}::before { background: ${layer(list, 'usual')} }`] : [];
            if (list.some((o) => (o.when ?? 'always') !== 'always')) rules.push(`${at()}:hover::before { background: ${layer(list, 'hover')} }`, ...(['taken', 'locked'] as const).map((state) => `${at(WHEN[state])}::before { background: ${layer(list, state)} }`));
            return rules;
        }));
        const hovered = vars('hover', true);
        if (hovered) out.push(`@media (hover: hover) { ${STATE.hover} { ${hovered} } }`);
        for (const state of ['taken', 'locked'] as const) rule(STATE[state], vars(state, true));
        // They move on the card one is at and on those taken: hundreds moving at once would weigh on a long page.
        if (drawings.some(isMoving)) for (const state of ['hover', 'taken'] as const) rule(STATE[state], vars(state, false), moving);
    }

    if (skin.tilt && !isPart) [-.8, .5, -.3, 1, -.6, .25, .7].forEach((share, n) => rule(inTurn(n), `rotate: ${+(share * skin.tilt!).toFixed(2)}deg`));
    if (skin.tilt && !isPart) out.push(`@container brew (min-width: ${LARGE}px) { :nth-child(n) > ${box()} { rotate: none } }`);
    if (skin.fills?.length && !isPart) skin.fills.forEach((fill, i) => {
        const isPicture = !fill.startsWith('#'), body = isPicture ? `background-image: url("${fill}") !important; background-size: cover !important; background-position: center !important` : `background-color: ${fill} !important`;
        for (const n of [0, 1, 2, 3, 4, 5, 6]) if (n % skin.fills!.length === i) rule(`${inTurn(n)} > ${card}.choice-selected`, body);
    });
    if (picture && picture.shape !== 'none') rule(`${card} img:not(.addon img)`, PICTURE[picture.shape]?.(picture.amount ?? 20));
    const { hover = 'none', taken = 'none', locked = 'none' } = effects;
    if (hover !== 'none') {
        moving.push(`${box()} { transition: transform .18s ease-out }`);
        const body = hover === 'lift' ? 'transform: translateY(-4px)' : hover === 'grow' ? 'transform: scale(1.02)' : '';
        if (body) moving.push(`@media (hover: hover) { ${box('.choice-enabled')}:hover { ${body}; z-index: 1 } }`);
    }
    if (taken === 'pulse') {
        rule(`${STATE.taken}::after`, `animation: brew-pulse 2.2s ease-in-out infinite`, moving);
        if (!isPart) moving.push('@keyframes brew-pulse { 50% { opacity: .55 } }');
    }
    if (taken === 'shine') {
        rule(card, `position: relative${corner ? '' : '; clip-path: inset(0)'}`);
        rule(`${card}.choice-selected::before`, `content: ""; position: absolute; z-index: 1; inset: 0; background: linear-gradient(105deg, transparent 40%, #fff5 50%, transparent 60%); transform: translateX(110%); animation: brew-shine .9s ease-out; pointer-events: none`, moving);
        if (!isPart) moving.push('@keyframes brew-shine { from { transform: translateX(-110%) } }');
    }
    if (locked !== 'none') { rule(`${STATE.locked}::before, ${STATE.locked}::after`, `opacity: ${locked === 'dim' ? .5 : .7}`); if (locked === 'grey') rule(STATE.locked, 'filter: grayscale(1)'); }

    if (!isPart) {
        if (skin.head) {
            const width = k(skin.head.width);
            rule('.row-header:has(h2)', `--k: 1; position: relative; overflow: visible !important; border-color: transparent !important`);
            rule('.row-header:has(h2)::after', `content: ""; position: absolute; inset: ${k(-(skin.head.out ?? 0))}; padding: 0; width: auto; max-width: none; border: 1px solid transparent; border-image: ${image(still(skin.head.svg), 'usual')} 33.333% / ${width} ${skin.head.isRepeated ? 'round' : 'stretch'}; pointer-events: none`);
        }
        const strip = (one: Strip) => `background: ${svgUrl(paintSvg(still(stripSvg(one)), { ...p, title: p.rowTitle ?? p.title }, lines))} center / 100% 100% no-repeat`, { title, between, bar } = skin.strips ?? {};
        if (title) rule('.row-header h2::after', `content: ""; display: block; width: ${title.width}%; height: ${title.size}px; margin: 6px auto; ${strip(title)}`);
        else if (skin.divider) rule('.row-header h2::after', `content: ""; display: block; max-width: 90%; width: ${skin.divider.width}px; height: ${skin.divider.height}px; margin: 4px auto 6px; background: ${image(still(skin.divider.svg), 'usual')} center / contain no-repeat`);
        if (between) rule('.row-bg:has(.choice)::after', `content: ""; display: block; width: ${between.width}%; height: ${between.size}px; margin: 14px auto 18px; ${strip(between)}`);
        if (bar) rule('.pointBar::before', `content: ""; position: absolute; left: ${(100 - bar.width) / 2}%; width: ${bar.width}%; bottom: calc(100% - ${+(bar.size / 2).toFixed(1)}px); height: ${bar.size}px; ${strip(bar)}; pointer-events: none`);
        else if (skin.bar) rule('.pointBar::before', `content: ""; position: absolute; left: 0; right: 0; bottom: 100%; height: ${skin.bar.height}px; background: ${image(still(skin.bar.svg), 'usual')} left bottom / ${skin.bar.width}px ${skin.bar.height}px repeat-x; pointer-events: none`);
        if (skin.css) out.push(skin.css);
    }
    if (moving.length) out.push(`@media (prefers-reduced-motion: no-preference) {\n${moving.join('\n')}\n}`);
    if (!isPart && (frame || hasLines || hasStickers)) out.push(`div:has(> div > ${card}) { container: brew / inline-size }`, `${box('.choice-small')} { --k: .8 }`, `@container brew (min-width: ${LARGE}px) { ${box(':not(.choice-small)')} { --k: 1.3 } }`, `@container brew (min-width: 1100px) { ${box(':not(.choice-small)')} { --k: 1.55 } }`);
    if (frame || hasLines || corner || hasStickers || skin.head) out.push(`@media (max-width: 700px) { ${box()}${isPart ? '' : `, ${box('.choice-small')}, ${box(':not(.choice-small)')}`}${skin.head && !isPart ? ', .row-header:has(h2)' : ''} { --k: .7${skin.tilt ? '; rotate: none' : ''} } }`);
    return out.join('\n');
}

const [START, END] = ['/* The skin of the game, made in Design. Changes here are lost: write below it. */', '/* End of the skin. */'];
/** The game's own CSS with this skin in it, or without one. */
export function withSkin(css: string, skin: string): string {
    const from = css.indexOf(START), to = css.indexOf(END);
    const rest = from >= 0 && to > from ? (css.slice(0, from) + css.slice(to + END.length)).replace(/^\n+/, '') : css;
    return skin ? `${START}\n${skin}\n${END}${rest ? `\n${rest}` : ''}` : rest;
}
