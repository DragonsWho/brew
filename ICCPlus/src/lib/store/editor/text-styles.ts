// Named styles for words: a shout, a whisper, a secret. Only those in use reach the game, as classes in its CSS (game-css.ts), so
// changing a style changes every place that has it. Typed as `1##words##`, some also with a mark of their own: `!!words!!`.
import { app } from '$core/store/state/app.svelte';

export const EFFECTS = ['none', 'glow', 'secret', 'shake', 'rainbow', 'stamp'] as const;
export type TextStyle = {
    id: string; name: string; /** Two signs around the words. */ mark?: string;
    color?: string; back?: string; /** Percent. */ size?: number; font?: string;
    isBold?: boolean; isItalic?: boolean; isCaps?: boolean; effect?: (typeof EFFECTS)[number];
};
export const READY: TextStyle[] = [
    { id: 'shout', name: 'Shout', mark: '!!', size: 130, isBold: true, isCaps: true },
    { id: 'whisper', name: 'Whisper', mark: '~~', size: 85, isItalic: true },
    { id: 'secret', name: 'Secret', mark: '||', effect: 'secret' },
    { id: 'marker', name: 'Marker', mark: '==', back: '#ffe066', color: '#2b2300' },
    { id: 'glow', name: 'Glow', color: '#8fe3ff', effect: 'glow' },
    { id: 'danger', name: 'Danger', color: '#ff4d4d', isBold: true, effect: 'shake' },
    { id: 'rainbow', name: 'Rainbow', isBold: true, effect: 'rainbow' },
    { id: 'stamp', name: 'Stamp', color: '#d0342c', isCaps: true, effect: 'stamp' },
];
const own = () => (app.textStyles ?? []) as TextStyle[];
/** Ready ones first, as the author may have changed them; the number typed is the place in this list. */
export function allStyles(): TextStyle[] {
    const mine = own();
    return [...READY.map((ready) => mine.find((one) => one.id === ready.id) ?? ready), ...mine.filter((one) => !READY.some((ready) => ready.id === one.id))];
}
export const classOf = (style: TextStyle) => 't-' + style.id;
export const styleOf = (el: Element | null | undefined) => allStyles().find((style) => el?.classList.contains(classOf(style)));

/** From now on the game knows this style. */
export function useStyle(style: TextStyle) {
    app.textStyles ??= [];
    const at = own().findIndex((one) => one.id === style.id);
    if (at < 0) app.textStyles.push(style);
    else app.textStyles[at] = style;
}
export function newStyle(name = 'My style'): TextStyle {
    let n = 1;
    while (own().some((one) => one.id === 'own-' + n)) n++;
    return { id: 'own-' + n, name, color: '#ff5fa8', isBold: true };
}

export function styleCss(style: TextStyle, selector = '.' + classOf(style)): string {
    const { color, back, size, font, isBold, isItalic, isCaps, effect } = style;
    const rules = [color && `color: ${color}`, back && `background: ${back}; padding: 0 .3em; border-radius: .25em; -webkit-box-decoration-break: clone; box-decoration-break: clone`, size && size !== 100 && `font-size: ${size}%`, font && `font-family: "${font}"`,
        isBold && 'font-weight: 700', isItalic && 'font-style: italic', isCaps && 'text-transform: uppercase; letter-spacing: .04em',
        effect === 'glow' && 'text-shadow: 0 0 .3em currentColor, 0 0 .8em currentColor',
        effect === 'secret' && 'filter: blur(.32em); cursor: pointer; transition: filter .25s',
        effect === 'rainbow' && 'background: linear-gradient(90deg, #ff5f6d, #ffb347, #f5e663, #5fd38d, #4fb3ff, #b07cff); -webkit-background-clip: text; background-clip: text; color: transparent',
        effect === 'stamp' && 'display: inline-block; padding: 0 .4em; border: .12em solid currentColor; border-radius: .2em; font-weight: 800; letter-spacing: .08em; rotate: -5deg; opacity: .85'].filter(Boolean).join('; ');
    const more = effect === 'secret' ? `\n${selector}:is(:hover, :active, :focus) { filter: none }` : effect === 'shake' ? `\n@media (prefers-reduced-motion: no-preference) { ${selector} { display: inline-block; animation: t-shake .35s linear infinite } }` : '';
    return `${selector} { ${rules} }${more}`;
}
export function textCss(): string {
    const list = own();
    return [...list.some((one) => one.effect === 'shake') ? ['@keyframes t-shake { 25% { transform: translate(.5px, -.6px) rotate(.4deg) } 50% { transform: translate(-.6px, .4px) } 75% { transform: translate(.4px, .6px) rotate(-.5deg) } }'] : [], ...list.map((one) => styleCss(one))].join('\n');
}
