// Cards let loose: anywhere in their row or beside it, turned, cut to a form, without a frame – a picture among them is such a card that
// cannot be taken. For the rules nothing changes, the card stays where it is in the list of its row. The place is kept on the card
// (`editorFree`) and written out as CSS (game-css.ts), so any ICC Plus 2 viewer shows it.
// All lengths are percents of the width of the row (cqw): the layout is the same on every screen, only its size differs.
import type { Choice, Row } from '$core/store/types';

export const FORMS: Record<string, string> = {
    circle: 'ellipse(50% 50%)', diamond: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', hexagon: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)',
    shield: 'polygon(0 0, 50% 6%, 100% 0, 100% 62%, 82% 84%, 50% 100%, 18% 84%, 0 62%)', banner: 'polygon(0 0, 100% 0, 100% 100%, 50% 88%, 0 100%)', arrow: 'polygon(0 0, 88% 0, 100% 50%, 88% 100%, 0 100%, 8% 50%)',
    slant: 'polygon(8% 0, 100% 0, 92% 100%, 0 100%)', burst: 'polygon(50% 0, 61% 14%, 79% 6%, 82% 24%, 100% 30%, 90% 48%, 100% 66%, 82% 74%, 80% 93%, 62% 85%, 50% 100%, 38% 85%, 20% 93%, 18% 74%, 0 66%, 10% 48%, 0 30%, 18% 24%, 21% 6%, 39% 14%)',
};
/** Forms that are as high as they are wide, when their text leaves room. */
const EVEN = new Set(['circle', 'diamond', 'hexagon', 'shield', 'burst']);
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'soft-light', 'color-dodge', 'luminosity'] as const;
export const MOVES = ['none', 'float', 'sway', 'breathe', 'spin', 'own'] as const;
export const PHONES = ['list', 'same', 'hide'] as const;

export type Free = {
    x: number; y: number; w: number;
    /** Size of its text: 16 px at the width the row had when the card was let loose. */
    text: number;
    /** Degrees. */
    turn?: number;
    /** Above others: more is nearer. */
    layer?: number;
    /** Neither frame nor color: only what is in it. */
    isBare?: boolean;
    /** A name of FORMS, or a polygon of one's own: "0 0, 100% 0, 50% 100%". */
    form?: string;
    /** Percent. */
    opacity?: number;
    blend?: (typeof BLENDS)[number];
    move?: (typeof MOVES)[number];
    /** For the move "own": what stands inside @keyframes, and how many seconds a round takes. */
    motion?: string; seconds?: number;
    /** Below 700 px: among the other cards, in the same place, or not at all. */
    phone?: (typeof PHONES)[number];
};
export const freeOf = (choice: Choice) => choice.editorFree as Free | undefined;
/** Nothing but a picture to look at. */
export const isPicture = (choice: Choice) => !!freeOf(choice)?.isBare && !!choice.isNotSelectable && !choice.title && !choice.text;

const n = (value: number) => +value.toFixed(3);
const OWN_FORM = /^\s*(-?[\d.]+%?\s+-?[\d.]+%?\s*(,\s*|$)){3,60}$/;
export const isForm = (text: string) => text in FORMS || OWN_FORM.test(text);
/** A polygon in percents, written with or without the signs. */
const outline = (form: string) => FORMS[form] ?? `polygon(${form.split(',').map((point) => point.trim().split(/\s+/).map((x) => (x.endsWith('%') ? x : `${x}%`)).join(' ')).join(', ')})`;

const MOVING = /^(transform|translate|rotate|scale|opacity|filter|clip-path|transform-origin|animation-timing-function)$/;
/** Steps of an animation, written by hand or by an AI: only what moves, turns, sizes or fades. Nothing left: undefined. */
export function readMotion(text: string): string | undefined {
    const steps: string[] = [];
    for (const [, at, body] of text.slice(0, 6000).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/((?:from|to|[\d.]+%)(?:\s*,\s*(?:from|to|[\d.]+%))*)\s*\{([^{}]*)\}/g)) {
        const kept = body.split(';').map((x) => x.trim()).filter((x) => MOVING.test(x.split(':')[0].trim()) && !/url\(|!important|[<>\\@]/i.test(x));
        if (kept.length) steps.push(`${at.replace(/\s+/g, ' ')} { ${kept.join('; ')} }`);
    }
    return steps.length ? steps.slice(0, 40).join('\n') : undefined;
}
/** What to give an AI for a motion of one's own. Not used now, kept for later. */
export const motionTask = (wish: string) => `Write the motion of a picture or a card on the page of a game, as the steps of one CSS animation: ${wish.trim() || 'something lively that fits'}.
Answer with the steps only, no @keyframes and no words around them, for example:
0%, 100% { translate: 0 0; rotate: var(--turn) }
50% { translate: 0 -10px; rotate: calc(var(--turn) + 3deg) }
It repeats without end, so the last step has to meet the first. Allowed: translate, scale, transform, opacity, filter, clip-path, transform-origin, animation-timing-function, and rotate, which starts from var(--turn), the tilt the author gave it. Calm enough to read beside it.`;

const KEYFRAMES: Record<string, string> = {
    float: '@keyframes brew-float { 50% { translate: 0 -10px } }', sway: '@keyframes brew-sway { 50% { rotate: calc(var(--turn) + 4deg) } }',
    breathe: '@keyframes brew-breathe { 50% { scale: 1.03 } }', spin: '@keyframes brew-spin { to { rotate: calc(var(--turn) + 360deg) } }',
};
const TIMES: Record<string, string> = { float: '5s ease-in-out', sway: '6s ease-in-out', breathe: '4s ease-in-out', spin: '40s linear' };

/** Rows with loose cards lie over the others unless told otherwise. */
export const liftOf = (row: Row) => row.editorLift ?? (row.objects.some((choice) => freeOf(choice)) ? 1 : 0);
export function freeCss(rows: Row[]): string {
    const out: string[] = [], phone: string[] = [], moves = new Set<string>();
    for (const row of rows) {
        const loose = row.objects.flatMap((choice) => { const free = freeOf(choice); return free ? [{ choice, free }] : []; });
        const height = row.editorFree?.height;
        const page = `.row-bg-${CSS.escape(row.id)}`, field = `${page} > .row:not(.row-header)`;
        // Over others: a click on its empty places goes to what is under it.
        if (row.editorLift) out.push(`${page}, ${page} > .row { pointer-events: none }`, `${page} > .row > * { pointer-events: auto }`);
        if (!loose.length) {
            if (row.editorLift) out.push(`${page} { position: relative; z-index: ${row.editorLift} }`);
            continue;
        }
        // The row is lifted: what leaves it would lie under the background of the next one.
        out.push(`${page} { container-type: inline-size; position: relative; z-index: ${liftOf(row)} }`, `${field} { position: relative${height ? `; min-height: ${n(height)}cqw` : ''} }`);
        if (height) phone.push(`${field} { min-height: 0 }`);
        for (const { choice, free } of loose) {
            const card = `${page} .choice-${CSS.escape(choice.id)}`, box = `${field} > :has(> div > .choice-${CSS.escape(choice.id)})`, around = `${page} div:has(> .choice-${CSS.escape(choice.id)})`;
            const { move = 'none', blend = 'normal', phone: small = free.isBare ? 'hide' : 'list' } = free, isSeenOnly = free.isBare && choice.isNotSelectable;
            out.push(`${box} { position: absolute; left: ${n(free.x)}cqw; top: ${n(free.y)}cqw; width: ${n(free.w)}cqw !important; max-width: none !important; z-index: ${free.layer ?? 1}; --turn: ${n(free.turn ?? 0)}deg; rotate: var(--turn); font-size: max(8px, ${n(free.text)}cqw)`
                + `${free.opacity !== undefined && free.opacity < 100 ? `; opacity: ${free.opacity / 100}` : ''}${blend !== 'normal' ? `; mix-blend-mode: ${blend}` : ''}${isSeenOnly ? '; pointer-events: var(--through, none)' : ''} }`);
            if (free.isBare) {
                out.push(`${around}::before, ${around}::after { display: none }`);
                out.push(`${card} { background: none !important; border: 0 !important; box-shadow: none !important; margin: 0 !important; padding: 0 !important; clip-path: none; overflow: visible !important; filter: none !important }`);
                out.push(`${card} img { width: 100% !important; margin: 0 !important; border: 0 !important }`);
                if (isPicture(choice)) out.push(`${card} .in-place { display: none }`); // the editor's hint "Choice title"
                // With a requirement it comes and goes with what the player takes.
                if (choice.requireds.length) out.push(`${around} { transition: opacity .5s; opacity: 1 !important; filter: none !important }`, `${around}:has(> .choice-disabled) { opacity: var(--waits, 0) !important }`);
            }
            if (free.form) {
                const cut = `${card} { clip-path: ${outline(free.form)} !important${free.isBare ? '' : `; padding: 9% !important; border: 0 !important; border-radius: 0 !important; justify-content: center${EVEN.has(free.form) ? '; aspect-ratio: 1' : ''}`} }${free.isBare ? '' : `\n${card} > * { flex-grow: 0 !important }`}`, bare = `${around}::before, ${around}::after { display: none }`;
                // Among the others on a phone it is a card like them.
                out.push(small === 'list' ? `@media (min-width: 700.02px) {\n${cut}\n${bare}\n}` : `${cut}\n${bare}`);
            }
            if (move === 'own') {
                const steps = readMotion(free.motion ?? '');
                if (steps) out.push(`@keyframes brew-own-${CSS.escape(choice.id)} {\n${steps}\n}`, `@media (prefers-reduced-motion: no-preference) { ${box} { animation: brew-own-${CSS.escape(choice.id)} ${n(free.seconds ?? 5)}s ease-in-out infinite } }`);
            } else if (move !== 'none') {
                moves.add(move);
                out.push(`@media (prefers-reduced-motion: no-preference) { ${box} { animation: brew-${move} ${TIMES[move]} infinite } }`);
            }
            if (small === 'hide') phone.push(`${box} { display: none }`);
            else if (small === 'list') phone.push(`${box} { position: relative; left: 0; top: 0; width: 100% !important; rotate: none; font-size: inherit; animation: none }`);
        }
    }
    for (const move of moves) out.push(KEYFRAMES[move]);
    if (phone.length) out.push(`@media (max-width: 700px) {\n${phone.join('\n')}\n}`);
    return out.join('\n');
}
