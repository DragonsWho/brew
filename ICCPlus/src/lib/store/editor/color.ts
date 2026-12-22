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
