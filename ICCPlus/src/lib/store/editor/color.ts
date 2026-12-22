/** 0 … 1, by WCAG. */
const channel = (hex: string, i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
};
const light = (hex: string) => channel(hex, 1) * .2126 + channel(hex, 3) * .7152 + channel(hex, 5) * .0722;
/** How far apart two #rrggbb colors are: 1 the same, 21 black and white; texts need 4.5, big ones 3. */
export function contrast(a: string, b: string) {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    return (x + .05) / (y + .05);
}
const probe = () => Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!;
/** Any CSS color as #rrggbb and its transparency ('' or two hex digits). */
export function hexOf(color?: string): [hex: string, alpha: string] {
    if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color ?? '')) return [color!.slice(0, 7), color!.length === 9 ? color!.slice(7) : ''];
    const ctx = probe();
    ctx.fillStyle = color || '#000000';
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return ['#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join(''), ''];
}

/** Lightness 0 … 1, chroma 0 … ~.3, hue in degrees: equal steps look equal, unlike HSL. */
export type Lch = [l: number, c: number, h: number];
export function lchOf(hex: string): Lch {
    const [r, g, b] = [1, 3, 5].map((i) => channel(hex, i));
    const [l, m, s] = [.4122214708 * r + .5363325363 * g + .0514459929 * b, .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b].map(Math.cbrt);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
/** The color, paler where the screen cannot show it so strong. */
export function hexFrom([l, c, h]: Lch): string {
    const a = h * Math.PI / 180;
    for (let strength = c; ; strength -= .004) {
        const C = Math.max(0, strength), A = C * Math.cos(a), B = C * Math.sin(a);
        const [x, y, z] = [l + .3963377774 * A + .2158037573 * B, l - .1055613458 * A - .0638541728 * B, l - .0894841775 * A - 1.291485548 * B].map((v) => v ** 3);
        const rgb = [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z];
        if (C > 0 && rgb.some((v) => v < -.0005 || v > 1.0005)) continue;
        return '#' + rgb.map((v) => Math.min(1, Math.max(0, v))).map((v) => Math.round((v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255).toString(16).padStart(2, '0')).join('');
    }
}
/** The same color, lighter or darker as far as it takes to be read on all of `backs`. */
export function readable(hex: string, backs: string[], least = 4.5): string {
    const worst = (color: string) => Math.min(...backs.map((back) => contrast(color, back)));
    if (worst(hex) >= least) return hex;
    const [l, c, h] = lchOf(hex);
    let best = hex;
    for (let step = .02; step < 1; step += .02) {
        for (const to of [l + step, l - step]) {
            if (to < 0 || to > 1) continue;
            const color = hexFrom([to, c, h]);
            if (worst(color) >= least) return color;
            if (worst(color) > worst(best)) best = color;
        }
    }
    return best;
}
