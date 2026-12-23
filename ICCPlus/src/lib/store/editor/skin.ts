// The skin of a game: frames, ornaments and effects around the cards, drawn as SVG. It is kept in `app.editorSkin` and written out as
// plain CSS into the game's own "Custom CSS" (between two marks), so any ICC Plus 2 viewer shows it and the engine knows nothing of it.
// A card is cut to a shape (clip-path); what lies on its edge is drawn on the element around it, ::after = frame, ::before = ornaments.
import { hexFrom, lchOf, readable } from './color';
import type { Palette } from './palette';
import { assemble, type Piece } from './pieces';

export const SHAPES = ['round', 'cut', 'step', 'scoop', 'ticket'] as const;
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

/** Where the skin goes: by default to every card. `margin`: the room ICC leaves around a card, inside the element the frame lies on. */
export type Where = { card?: string; margin?: number; margins?: Record<string, number>; isPart?: boolean };

export function skinCss(whole: Skin, p: Colors, { card = '.choice', margin = 0, margins = {}, isPart }: Where = {}): string {
    const skin = assemble(whole), lines = linesOf(p, skin.lines), out: string[] = [], moving: string[] = [];
    const rule = (selector: string, body: string | false | undefined, list = out) => { if (body) list.push(`${selector} { ${body} }`); };
    const box = (state = '') => `div:has(> ${card}${state})`;
    const STATE = { usual: box(), hover: `${box()}:hover`, taken: box('.choice-selected'), locked: box('.choice-disabled') };
    const image = (svg: string, state: keyof typeof STATE) => svgUrl(paintSvg(svg, p, lines, state));
    const { frame, ornaments = [], effects = {}, texture, picture, corner } = skin, glow = effects.glow ?? 10;
    const at = (away: number) => (margin || away ? `calc(${margin}px - ${k(away)})` : '0px');

    rule(box(), `--k: 1; position: relative; isolation: isolate`);
    for (const [row, n] of Object.entries(margins)) if (n !== margin) for (const [layer, away] of [['after', frame?.out ?? 0], ['before', 20]] as const) rule(`${box(`.row-${row}`)}::${layer}`, `inset: calc(${n}px - ${k(away)}) !important`);
    rule(card, [corner && `clip-path: ${outline(corner)}; border-radius: 0 !important`, frame && 'border-color: transparent !important; box-shadow: none !important', skin.inside !== undefined && `padding: ${k(skin.inside)} !important`,
        texture && `background-image: ${svgUrl(paintSvg(still(texture.svg), p, lines))} !important; background-size: ${texture.size}px !important; background-repeat: repeat !important`].filter(Boolean).join('; '));

    if (frame) {
        // The border is 1 px and only the picture on it is wide: a wide border would not let a low card be low.
        const width = k(frame.width);
        rule(`${box()}::after`, `content: ""; position: absolute; z-index: 1; inset: ${at(frame.out ?? 0)}; border: 1px solid transparent; border-image: ${image(still(frame.svg), 'usual')} 33.333% / ${width} ${frame.isRepeated ? 'round' : 'stretch'}; pointer-events: none`);
        for (const state of ['hover', 'taken', 'locked'] as const) {
            const svg = frame[state] ?? frame.svg;
            const body = `border-image-source: ${image(still(svg), state)}${state !== 'locked' && glow && effects[state] && ['glow', 'pulse', 'shine'].includes(effects[state]) ? `; filter: drop-shadow(0 0 ${k(glow / 2)} ${lines[state]}aa)` : ''}`;
            if (state === 'hover') out.push(`@media (hover: hover) { ${STATE.hover}::after { ${body} } }`);
            else rule(`${STATE[state]}::after`, body);
        }
        for (const state of ['usual', 'taken'] as const) if (isMoving(frame[state as 'taken'] ?? frame.svg)) rule(`${STATE[state]}::after`, `border-image-source: ${image(frame[state as 'taken'] ?? frame.svg, state)}`, moving);
    }

    if (ornaments.length) {
        // All on one layer, 20 px wider than the card at each side or as far as the largest reaches.
        const reach = Math.max(20, ...ornaments.map((o) => o.size / 2 + Math.max(Math.abs(o.x ?? 0), Math.abs(o.y ?? 0))));
        const place = (o: Ornament) => {
            const [v, h] = [/top|bottom/.exec(o.at)?.[0], /left|right/.exec(o.at)?.[0]], x = o.x ?? 0, y = o.y ?? 0, edge = reach - o.size / 2;
            const middle = `calc(${+(o.along ?? 50).toFixed(1)}% + `;
            return `${h ? `${h} ${k(edge + x)}` : `left ${middle}${k(x)})`} ${v ? `${v} ${k(edge + y)}` : `top ${middle}${k(y)})`} / ${k(o.size)} ${k(o.size)} no-repeat`;
        };
        // Each drawing stands once a state, as a variable: a sticker in four corners is not written out sixteen times.
        const drawings = [...new Set(ornaments.map((o) => o.svg))], usual = drawings.map((svg) => image(still(svg), 'usual'));
        const vars = (state: keyof typeof STATE, isStill: boolean) => drawings.flatMap((svg, i) => { const url = image(isStill ? still(svg) : svg, state); return state !== 'usual' && url === usual[i] ? [] : [`--o${i}: ${url}`]; }).join('; ');
        const layer = (state: keyof typeof STATE) => ornaments.filter((o) => (o.when ?? 'always') === 'always' || o.when === state)
            .map((o) => `var(--o${drawings.indexOf(o.svg)}) ${place(o)}`).join(', ') || 'none';
        const differ = new Set(ornaments.map((o) => o.when ?? 'always')).size > 1 || (ornaments[0].when ?? 'always') !== 'always';
        const body = (state: 'hover' | 'taken' | 'locked') => [vars(state, true), differ && `background: ${layer(state)}`].filter(Boolean).join('; ');
        rule(`${box()}::before`, `content: ""; position: absolute; z-index: 2; inset: ${at(reach)}; ${vars('usual', true)}; background: ${layer('usual')}; pointer-events: none`);
        if (body('hover')) out.push(`@media (hover: hover) { ${STATE.hover}::before { ${body('hover')} } }`);
        for (const state of ['taken', 'locked'] as const) rule(`${STATE[state]}::before`, body(state));
        // They move on the card one is at and on those taken: hundreds moving at once would weigh on a long page.
        if (drawings.some(isMoving)) for (const state of ['hover', 'taken'] as const) rule(`${STATE[state]}::before`, vars(state, false), moving);
        for (const [row, n] of Object.entries(margins)) if (n !== margin) rule(`${box(`.row-${row}`)}::before`, `inset: calc(${n}px - ${k(reach)}) !important`);
    }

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
    if (locked !== 'none') rule(STATE.locked, locked === 'dim' ? 'opacity: .55' : 'filter: grayscale(1) opacity(.75)');

    if (!isPart) {
        if (skin.head) {
            const width = k(skin.head.width);
            rule('.row-header:has(h2)', `--k: 1; position: relative; overflow: visible !important; border-color: transparent !important`);
            rule('.row-header:has(h2)::after', `content: ""; position: absolute; inset: ${k(-(skin.head.out ?? 0))}; padding: 0; width: auto; max-width: none; border: 1px solid transparent; border-image: ${image(still(skin.head.svg), 'usual')} 33.333% / ${width} ${skin.head.isRepeated ? 'round' : 'stretch'}; pointer-events: none`);
        }
        if (skin.divider) rule('.row-header h2::after', `content: ""; display: block; max-width: 90%; width: ${skin.divider.width}px; height: ${skin.divider.height}px; margin: 4px auto 6px; background: ${image(still(skin.divider.svg), 'usual')} center / contain no-repeat`);
        if (skin.bar) rule('.pointBar::before', `content: ""; position: absolute; left: 0; right: 0; bottom: 100%; height: ${skin.bar.height}px; background: ${image(still(skin.bar.svg), 'usual')} left bottom / ${skin.bar.width}px ${skin.bar.height}px repeat-x; pointer-events: none`);
        if (skin.css) out.push(skin.css);
    }
    if (moving.length) out.push(`@media (prefers-reduced-motion: no-preference) {\n${moving.join('\n')}\n}`);
    if (frame || corner || ornaments.length || skin.head) out.push(`@media (max-width: 700px) { ${box()}${skin.head && !isPart ? ', .row-header:has(h2)' : ''} { --k: .7 } }`);
    return out.join('\n');
}

const [START, END] = ['/* The skin of the game, made in Design. Changes here are lost: write below it. */', '/* End of the skin. */'];
/** The game's own CSS with this skin in it, or without one. */
export function withSkin(css: string, skin: string): string {
    const from = css.indexOf(START), to = css.indexOf(END);
    const rest = from >= 0 && to > from ? (css.slice(0, from) + css.slice(to + END.length)).replace(/^\n+/, '') : css;
    return skin ? `${START}\n${skin}\n${END}${rest ? `\n${rest}` : ''}` : rest;
}
