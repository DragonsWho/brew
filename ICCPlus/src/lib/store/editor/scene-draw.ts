// A drawing for a scene: an SVG that somebody wrote, most often an AI in a chat of its own, with its motion in it. It becomes a picture like
// any other (a data URL in an <img>), so nothing in it can run or load.
export const isDrawing = (image: string) => /^data:image\/svg\+xml[;,]/.test(image);

export function codeOf(image: string): string {
    const at = image.indexOf(',') + 1;
    if (!image.slice(0, at).includes(';base64')) return decodeURIComponent(image.slice(at));
    return new TextDecoder().decode(Uint8Array.from(atob(image.slice(at)), (c) => c.charCodeAt(0)));
}
const toImage = (svg: string) => 'data:image/svg+xml;base64,' + btoa(Array.from(new TextEncoder().encode(svg), (n) => String.fromCharCode(n)).join(''));

/** The drawing in an answer, whatever is written around it. Nothing usable: undefined. */
export function readDrawing(text: string): string | undefined {
    const code = /<svg[\s\S]*<\/svg>/i.exec(text)?.[0];
    if (!code || code.length > 400_000) return;
    const named = /<svg[^>]*\sxmlns=/i.test(code) ? code : code.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const whole = /xlink:/.test(named) && !/xmlns:xlink=/.test(named) ? named.replace(/<svg/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"') : named;
    const page = new DOMParser().parseFromString(whole, 'image/svg+xml'), svg = page.documentElement;
    if (svg.localName !== 'svg' || page.querySelector('parsererror')) return;
    for (const el of [svg, ...svg.querySelectorAll('*')]) {
        if (/^(script|foreignobject|iframe)$/i.test(el.localName)) { el.remove(); continue; }
        for (const { name, value } of [...el.attributes]) if (/^on/i.test(name) || /href$/i.test(name) && !/^\s*(#|data:image\/)/i.test(value)) el.removeAttribute(name);
    }
    // Without a size some browsers draw it 300 x 150.
    const [, , width, height] = (svg.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
    if (width > 0 && height > 0) { svg.setAttribute('width', `${width}`); svg.setAttribute('height', `${height}`); }
    return toImage(new XMLSerializer().serializeToString(svg));
}

/** `height`: percent of the width, of a background. */
export function drawTask(wish: string, { isCover, height, old }: { isCover?: boolean; height?: number; old?: string }) {
    const size = isCover ? `viewBox="0 0 1200 ${Math.round(12 * (height || 56))}"; it fills its whole frame and may be cut at the edges, so nothing important stands there` : 'a viewBox as large as the figure itself, about 600 on its longer side, no background: it stands on another picture';
    return `${old ? 'Change this drawing' : 'Draw a picture'} for a scene in a game, as one SVG: ${wish.trim() || (old ? 'make it better' : isCover ? 'a quiet place at night' : 'something alive that fits a fairy tale')}.
Size: ${size}.
Give it life with motion inside the SVG: CSS @keyframes in a <style>, or <animate> and <animateTransform>. Slow and calm, without end, the last step meets the first; let several parts move, each in a time of its own (hair, light, breath, leaves). Turn a part around its own joint: transform-box:fill-box and transform-origin.
Only shapes, paths, gradients, masks and filters. No scripts, no text, no pictures or fonts from elsewhere. Under 40 000 characters.
Answer with the SVG only.${old ? `\n\nThe drawing now:\n${old}` : ''}`;
}
export const moveTask = (wish: string) => `Write the motion of a picture in a scene of a game, as the steps of one CSS animation: ${wish.trim() || 'something lively that fits'}.
Answer with the steps only, no @keyframes and no words around them, for example:
0%, 100% { transform: translateY(0) rotate(0) }
50% { transform: translateY(-2%) rotate(2deg) }
It repeats without end, so the last step has to meet the first. Allowed: transform, translate, rotate, scale, opacity, filter, clip-path, transform-origin, animation-timing-function.`;
