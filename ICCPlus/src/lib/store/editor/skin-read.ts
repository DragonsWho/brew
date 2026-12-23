// Reads a skin that somebody else wrote – an AI, a file – and lets through only what a skin may hold. An SVG here is only ever shown as
// a picture, where a browser runs no scripts and loads nothing; it is still cleaned, so that nothing else ends up in the project.
import { BLOCKS, COLORS, DANCES, SIDES, SIZES, STRIPS, STYLES, type Piece, type Strip } from './pieces';
import { ARTS } from './stickers';
import { HOVERS, LOCKEDS, PICTURES, PLACES, SHAPES, TAKENS, WHENS, type Frame, type Skin } from './skin';

const MOST_SVG = 40_000, MOST_CSS = 12_000;
const BAD = 'script, foreignObject, iframe, audio, video, a, image, feImage';

/** A clean SVG, or an error said in words an author can hand to the AI. */
export function readSvg(text: unknown, what: string, isFrame = false): string {
    if (typeof text !== 'string' || !text.trim()) throw new Error(`${what}: there is no SVG.`);
    let source = text.trim().replace(/^```\w*\s*|\s*```$/g, '');
    if (source.length > MOST_SVG) throw new Error(`${what}: the SVG has ${Math.round(source.length / 1000)} thousand characters, at most ${MOST_SVG / 1000} are allowed. Draw it with fewer points.`);
    if (!/<svg[^>]*\sxmlns=/.test(source)) source = source.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const doc = new DOMParser().parseFromString(source, 'image/svg+xml'), root = doc.documentElement, broken = doc.querySelector('parsererror');
    if (broken || root.localName !== 'svg') throw new Error(`${what}: the SVG is broken${broken ? ` (${broken.textContent!.replace(/\s+/g, ' ').slice(0, 140)})` : ''}.`);
    for (const el of root.querySelectorAll(BAD)) el.remove();
    for (const el of [root, ...root.querySelectorAll('*')]) {
        for (const { name, value } of [...el.attributes]) {
            const isLink = /(^|:)href$/i.test(name);
            if (/^on/i.test(name) || isLink && !value.trim().startsWith('#') || !isLink && /url\(\s*['"]?(?!\s*['"]?#)/i.test(value)) el.removeAttribute(name);
        }
        if (el.localName === 'style') el.textContent = (el.textContent ?? '').replace(/@import[^;]*;?/gi, '').replace(/url\(\s*['"]?(?!#)[^)]*\)/gi, 'none');
    }
    const box = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
    const [w, h] = box.length === 4 && box.every(Number.isFinite) ? box.slice(2) : [parseFloat(root.getAttribute('width') ?? ''), parseFloat(root.getAttribute('height') ?? '')];
    if (!(w > 0 && h > 0)) throw new Error(`${what}: the SVG needs a viewBox, for example viewBox="0 0 ${isFrame ? '300 300' : '40 40'}".`);
    if (isFrame && Math.abs(w - h) > 1) throw new Error(`${what}: a frame has to be square, viewBox="0 0 300 300".`);
    if (box.length !== 4) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
    // The nine parts are counted from the size of the picture; a small one would be drawn coarse.
    root.setAttribute('width', String(isFrame ? Math.max(300, w) : w));
    root.setAttribute('height', String(isFrame ? Math.max(300, h) : h));
    return new XMLSerializer().serializeToString(root);
}

/** Only rules for what belongs to the game, nothing from outside, nothing that covers the page. */
export function readCss(text: unknown): string {
    if (typeof text !== 'string' || !text.trim()) return '';
    if (text.length > MOST_CSS) throw new Error(`css: ${Math.round(text.length / 1000)} thousand characters, at most ${MOST_CSS / 1000} are allowed.`);
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    const OURS = /\.(choice|row|pointBar|addon|bg-overlay)/;
    const keep = (rules: CSSRuleList): string => [...rules].map((rule) => {
        if (rule instanceof CSSStyleRule) {
            if (!rule.selectorText.split(/,(?![^(]*\))/).every((part) => OURS.test(part))) return '';
            if (/url\(\s*['"]?(?!data:|#)/i.test(rule.cssText) || /position:\s*(fixed|sticky)/i.test(rule.cssText)) return '';
            return rule.cssText;
        }
        if (rule instanceof CSSKeyframesRule) return /url\(/i.test(rule.cssText) ? '' : rule.cssText;
        if (rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule) {
            const inner = keep(rule.cssRules);
            return inner && `@${rule instanceof CSSMediaRule ? `media ${rule.media.mediaText}` : `supports ${rule.conditionText}`} { ${inner} }`;
        }
        return '';
    }).filter(Boolean).join('\n');
    return keep(sheet.cssRules);
}

const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const amount = (value: unknown, least: number, most: number, usual: number) => (Number.isFinite(Number(value ?? NaN)) ? Math.min(most, Math.max(least, Number(value))) : usual);
const oneOf = <T extends string>(value: unknown, list: readonly T[], what: string): T | undefined => {
    if (value === undefined || value === null) return undefined;
    if (!list.includes(value as T)) throw new Error(`${what}: "${String(value).slice(0, 30)}" is not one of ${list.join(', ')}.`);
    return value as T;
};

/** Pieces of a frame (pieces.ts). */
function readPiece(p: any, i: number): Piece {
    const what = `piece ${i + 1}`, all = [p?.on ?? []].flat().slice(0, 9).map((x: unknown) => oneOf(x, SIZES, `${what}, on`)!), on = SIZES.filter((size) => all.includes(size));
    return { ...readKind(p, what), ...(on.length === 1 ? { on: on[0] } : on.length === 2 ? { on } : {}) };
}
const tintOf = (value: unknown, what: string, usual: string) => (isColor(value) ? value : oneOf(value, COLORS, `${what}, color`) ?? usual);
const OWN_PICTURE = /^data:image\/(png|webp|jpeg);base64,[\w+/=]+$/;
const artIn = (value: unknown, what: string, more: readonly string[] = []): string => {
    if (typeof value === 'string' && (/^text:[^<>&]{1,12}$/u.test(value) || OWN_PICTURE.test(value) && value.length < 120_000)) return value;
    return oneOf(value, [...Object.keys(ARTS), ...more], `${what}, art`) ?? 'heart';
};
function readStrip(s: any, what: string): Strip {
    const art = (key: string) => (s[key] ? { [key]: artIn(s[key], what) } : {});
    return { line: oneOf(s.line, STRIPS, `${what}, line`) ?? 'solid', ...art('bead'), ...art('middle'), ...art('ends'), color: tintOf(s.color, what, 'line'), second: tintOf(s.second ?? s.color, what, 'line'), size: amount(s.size, 4, 80, 20), width: amount(s.width, 10, 100, 40), ...(s.edge ? { edge: amount(s.edge, 0, 6, 0), edgeColor: tintOf(s.edgeColor, what, '#ffffff') } : {}) };
}
function readKind(p: any, what: string): Piece {
    const tint = (value: unknown, usual: string) => tintOf(value, what, usual), art = (value: unknown, more?: readonly string[]) => artIn(value, what, more);
    const stuck = () => ({ edge: amount(p.edge, 0, 8, 0), ...(p.edgeColor ? { edgeColor: tint(p.edgeColor, 'card') } : {}), when: oneOf(p.when, WHENS, `${what}, when`) ?? 'always' as const, dance: oneOf(p.dance, DANCES, `${what}, dance`) ?? 'none' as const });
    switch (oneOf(p?.kind, ['line', 'sticker', 'sprinkle', 'pattern'] as const, `${what}, kind`)) {
        case 'sticker': {
            const at = [p.at ?? 'top'].flat().slice(0, 8).map((x: unknown) => oneOf(x, PLACES, `${what}, at`)!);
            return { kind: 'sticker', art: art(p.art), at, size: amount(p.size, 5, 160, 28), x: amount(p.x, -120, 120, 0), y: amount(p.y, -120, 120, 0), turn: amount(p.turn, -180, 180, 0), color: tint(p.color, 'line'), ...(p.isSame ? { isSame: true } : {}), ...stuck() };
        }
        case 'sprinkle': return { kind: 'sprinkle', arts: [p.arts ?? 'sparkle'].flat().slice(0, 8).map((x: unknown) => art(x)), colors: [p.colors ?? 'line'].flat().slice(0, 8).map((x: unknown) => tint(x, 'line')), count: amount(p.count, 1, 24, 10), size: amount(p.size, 5, 60, 16), seed: Math.round(amount(p.seed, 1, 9999, 1)), ...stuck() };
        case 'pattern': return { kind: 'pattern', art: art(p.art, BLOCKS), size: amount(p.size, 6, 200, 26), gap: amount(p.gap, 0, 100, 12), color: tint(p.color, 'line'), opacity: amount(p.opacity, 1, 100, 10) };
        case 'line': {
            const named = [p.sides ?? []].flat().slice(0, 9).map((x: unknown) => oneOf(x, SIDES, `${what}, sides`)!), sides = SIDES.filter((side) => named.includes(side)), x = amount(p.x, -40, 40, 0), y = amount(p.y, -40, 40, 0);
            return { kind: 'line', style: oneOf(p.style, STYLES, `${what}, style`) ?? 'solid', at: amount(p.at, -20, 40, 2), width: amount(p.width, .5, 40, 2), color: tint(p.color, 'line'), ...(p.art ? { art: art(p.art) } : {}), ...(p.second ? { second: tint(p.second, 'card') } : {}), ...(p.third ? { third: tint(p.third, 'second') } : {}), ...(sides.length ? { sides } : {}), ...(x ? { x } : {}), ...(y ? { y } : {}) };
        }
        default: throw new Error(`${what}: it has no kind.`);
    }
}

export function readSkin(data: any): Skin {
    if (typeof data !== 'object' || !data) throw new Error('There is no skin in this text.');
    const skin: Skin = { name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 40) : 'My frames' };
    const readFrame = (from: any, what: string): Frame => {
        const frame: Frame = { svg: readSvg(from.svg, what, true), width: amount(from.width, 6, 120, 36), out: amount(from.out, 0, 60, 0) };
        if (from.isRepeated) frame.isRepeated = true;
        for (const state of ['hover', 'taken', 'locked'] as const) if (from[state]) frame[state] = readSvg(from[state], `${what}, ${state}`, true);
        return frame;
    };
    if (data.corner) skin.corner = { shape: oneOf(data.corner.shape, SHAPES, 'corner.shape') ?? 'round', size: amount(data.corner.size, 0, 60, 12) };
    if (Array.isArray(data.pieces)) skin.pieces = data.pieces.slice(0, 16).map(readPiece);
    if (Array.isArray(data.variants)) skin.variants = data.variants.slice(0, 9).filter(Array.isArray).map((set: any[]) => set.slice(0, 16).map(readPiece));
    if (data.isVaried) skin.isVaried = true;
    if (data.tilt) skin.tilt = amount(data.tilt, 0, 8, 0);
    const fills = Array.isArray(data.fills) ? data.fills.filter((fill: unknown) => isColor(fill) || typeof fill === 'string' && OWN_PICTURE.test(fill) && fill.length < 600_000).slice(0, 7) : [];
    if (fills.length) skin.fills = fills;
    const strips = Object.fromEntries((['title', 'between', 'bar'] as const).flatMap((place) => (data.strips?.[place] ? [[place, readStrip(data.strips[place], `strips.${place}`)]] : [])));
    if (Object.keys(strips).length) skin.strips = strips;
    if (data.frame) skin.frame = readFrame(data.frame, 'frame');
    if (data.head) skin.head = readFrame(data.head, 'head');
    if (data.inside !== undefined) skin.inside = amount(data.inside, 0, 40, 6);
    if (Array.isArray(data.ornaments)) {
        skin.ornaments = data.ornaments.slice(0, 8).map((o: any, i: number) => ({
            svg: readSvg(o?.svg, `ornament ${i + 1}`), at: oneOf(o.at, PLACES, `ornament ${i + 1}, at`) ?? 'top', size: amount(o.size, 6, 200, 28),
            x: amount(o.x, -200, 200, 0), y: amount(o.y, -200, 200, 0), when: oneOf(o.when, WHENS, `ornament ${i + 1}, when`) ?? 'always',
        }));
    }
    if (data.texture) skin.texture = { svg: readSvg(data.texture.svg, 'texture'), size: amount(data.texture.size, 4, 800, 60) };
    if (data.picture) skin.picture = { shape: oneOf(data.picture.shape, PICTURES, 'picture.shape') ?? 'none', amount: amount(data.picture.amount, 0, 60, 20) };
    if (data.effects) {
        const e = data.effects;
        skin.effects = { hover: oneOf(e.hover, HOVERS, 'effects.hover') ?? 'none', taken: oneOf(e.taken, TAKENS, 'effects.taken') ?? 'none', locked: oneOf(e.locked, LOCKEDS, 'effects.locked') ?? 'none', glow: amount(e.glow, 0, 40, 10) };
    }
    if (data.divider) skin.divider = { svg: readSvg(data.divider.svg, 'divider'), width: amount(data.divider.width, 20, 900, 260), height: amount(data.divider.height, 2, 120, 20) };
    if (data.bar) skin.bar = { svg: readSvg(data.bar.svg, 'bar'), width: amount(data.bar.width, 4, 1200, 80), height: amount(data.bar.height, 2, 60, 10) };
    const lines = Object.fromEntries(Object.entries(data.lines ?? {}).filter(([key, value]) => ['usual', 'second', 'hover', 'taken', 'locked'].includes(key) && isColor(value)));
    if (Object.keys(lines).length) skin.lines = lines;
    const css = readCss(data.css);
    if (css) skin.css = css;
    return skin;
}

const SEAMS: [name: string, along: 'x' | 'y', at: number, from: number][] = [
    ['top left corner and top side', 'x', 100, 0], ['top side and top right corner', 'x', 200, 0], ['bottom left corner and bottom side', 'x', 100, 200], ['bottom side and bottom right corner', 'x', 200, 200],
    ['top left corner and left side', 'y', 100, 0], ['left side and bottom left corner', 'y', 200, 0], ['top right corner and right side', 'y', 100, 200], ['right side and bottom right corner', 'y', 200, 200],
];
/** Where the lines of a frame do not go on from a corner into the side beside it: the most common slip in a drawing made blind. */
export async function brokenSeams(svg: string): Promise<string[]> {
    const img = new Image(300, 300);
    img.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/\{\w+\}/g, '#ff0000'));
    try { await img.decode(); } catch { return []; }
    const ctx = Object.assign(document.createElement('canvas'), { width: 300, height: 300 }).getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, 300, 300);
    const { data } = ctx.getImageData(0, 0, 300, 300);
    const isInk = (x: number, y: number) => data[(y * 300 + x) * 4 + 3] > 60;
    return SEAMS.filter(([, along, at, from]) => {
        // A little before and a little after the seam; a line may lean, so two pixels aside still count as met.
        const ink = (off: number) => Array.from({ length: 100 }, (_, i) => (along === 'x' ? isInk(at + off, from + i) : isInk(from + i, at + off)));
        const [before, after] = [ink(-3), ink(2)];
        const lost = (a: boolean[], b: boolean[]) => a.filter((on, i) => on && !b.slice(Math.max(0, i - 2), i + 3).some(Boolean)).length;
        return lost(before, after) > 2 || lost(after, before) > 2;
    }).map(([name]) => name);
}
