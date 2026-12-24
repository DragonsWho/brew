// The player's bar and windows take their colors from the game.
import { app } from '../store/state/app.svelte';

/** Red, green, blue and opacity of `#rgb`, `#rrggbb` or `#rrggbbaa`. */
function parts(color: unknown) {
    const hex = /^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(String(color ?? '').trim())?.[1];
    if (!hex) return;
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return { solid: `#${full.slice(0, 6)}`, rgb: [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)), a: full.length === 8 ? parseInt(full.slice(6), 16) / 255 : 1 };
}
/** The windows are dark or light like the bar, or like the page if the bar is see-through. */
export function windowLook() {
    const bar = parts(app.styling.barBackgroundColor), from = bar && bar.a > .5 ? bar : parts(app.styling.backgroundColor);
    const [r, g, b] = from?.rgb ?? [30, 30, 34];
    return { isDark: r * .299 + g * .587 + b * .114 < 140, tint: from?.solid ?? '#1e1e22' };
}
