// Fonts that live in the project. A Google font is taken once, by the editor, and put into `customFonts` as a style sheet of its own
// (a data: address): every viewer loads that list, so the game asks no other site and cannot lose its fonts.
import { app } from '$core/store/state/app.svelte';
import { textFonts } from './state.svelte';

/** Good ones to start from. `cyr`: has Cyrillic letters. */
export const FONTS: { name: string; kind: string; cyr?: boolean }[] = [
    ...['Inter', 'Open Sans', 'Nunito', 'Fira Sans', 'PT Sans', 'Rubik'].map((name) => ({ name, kind: 'Plain', cyr: true })),
    ...['Lora', 'Merriweather', 'EB Garamond', 'PT Serif', 'Cormorant Garamond', 'Alegreya', 'Spectral', 'Playfair Display'].map((name) => ({ name, kind: 'Book', cyr: true })), { name: 'Crimson Text', kind: 'Book' },
    ...['Cinzel', 'IM Fell English SC', 'MedievalSharp', 'Uncial Antiqua', 'Pirata One', 'Almendra', 'Metamorphous'].map((name) => ({ name, kind: 'Fantasy' })), { name: 'Ruslan Display', kind: 'Fantasy', cyr: true }, { name: 'Forum', kind: 'Fantasy', cyr: true },
    ...['Orbitron', 'Audiowide', 'Rajdhani', 'Share Tech Mono'].map((name) => ({ name, kind: 'Future' })), ...['Exo 2', 'Play', 'Jura', 'Russo One'].map((name) => ({ name, kind: 'Future', cyr: true })),
    ...['Special Elite', 'Creepster', 'Nosifer'].map((name) => ({ name, kind: 'Dark' })), ...['Rubik Wet Paint', 'Old Standard TT', 'Kelly Slab'].map((name) => ({ name, kind: 'Dark', cyr: true })),
    ...['Caveat', 'Marck Script', 'Pacifico', 'Lobster', 'Comfortaa', 'Neucha', 'Amatic SC'].map((name) => ({ name, kind: 'Hand', cyr: true })), { name: 'Bangers', kind: 'Hand' },
];

const HEAD = 'data:text/css;base64,';
type Part = { name: string; css: string; file: string };
/** `cafeicc font: Inter | latin, cyrillic` – which font an address holds, and which of its letters. */
export function insideOf(address: string): { name: string; parts: string[] } | undefined {
    if (!address.startsWith(HEAD)) return;
    const found = /^\/\* cafeicc font: ([^|]+) \| ([^*]*) \*\//.exec(atob(address.slice(HEAD.length, HEAD.length + 1200)));
    return found ? { name: found[1], parts: found[2].split(', ') } : undefined;
}
const at = (name: string) => app.customFonts.findIndex((address) => insideOf(address)?.name === name);

/** All texts the player can see, as a set of code points. */
function letters(): Set<number> {
    const found = new Set<number>();
    const walk = (value: unknown) => {
        if (typeof value === 'string') {
            if (value.length < 200000 && !value.startsWith('data:')) for (const letter of value) found.add(letter.codePointAt(0)!);
        } else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) if (!/^(image|styling|requireds)$/.test(key)) walk(inner);
    };
    walk([app.rows, app.backpack, app.pointTypes, app.words]);
    return found;
}
/** Is a letter of the game in `U+0400-045F, U+2116`? */
function covers(range: string, used: Set<number>) {
    return range.split(',').some((one) => {
        const [from, to = from] = one.trim().replace(/^U\+/i, '').split('-');
        const [a, b] = [parseInt(from.replace(/\?/g, '0'), 16), parseInt(to.replace(/\?/g, 'F'), 16)];
        for (const code of used) if (code >= a && code <= b) return true;
        return false;
    });
}

const sheets = new Map<string, Promise<Part[]>>();
/** The parts Google cuts a font into: one for each script. */
function partsOf(name: string) {
    let sheet = sheets.get(name);
    if (!sheet) {
        sheet = fetch(`https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}&display=swap`).then(async (answer) => {
            if (!answer.ok) throw new Error(`No font ${name}`);
            // One with very many letters is cut into numbered parts.
            return [...(await answer.text()).matchAll(/\/\*\s*([\w[\]-]+)\s*\*\/\s*(@font-face\s*{[^}]*})/g)].map(([, part, css]) => ({ name: part, css, file: /url\(([^)]+)\)/.exec(css)![1] }));
        });
        sheet.catch(() => sheets.delete(name));
        sheets.set(name, sheet);
    }
    return sheet;
}
const files = new Map<string, Promise<string>>();
function fileOf(address: string) {
    let file = files.get(address);
    if (!file) {
        file = fetch(address).then(async (answer) => {
            if (!answer.ok) throw new Error('No font file');
            let text = '';
            for (const byte of new Uint8Array(await answer.arrayBuffer())) text += String.fromCharCode(byte);
            return btoa(text);
        });
        file.catch(() => files.delete(address));
        files.set(address, file);
    }
    return file;
}

/** Puts a Google font into the project, with the scripts its texts use. False: it stays a link to Google. */
export async function embedFont(name: string): Promise<boolean> {
    const game = app.styling;
    try {
        const used = letters(), has = insideOf(app.customFonts[at(name)] ?? '')?.parts ?? [];
        const parts = (await partsOf(name)).filter((part) => part.name === 'latin' || has.includes(part.name) || covers(/unicode-range:([^;}]*)/.exec(part.css)?.[1] ?? '', used));
        if (!parts.length || parts.every((part) => has.includes(part.name))) return parts.length > 0;
        const css = await Promise.all(parts.map(async (part) => part.css.replace(part.file, `data:font/woff2;base64,${await fileOf(part.file)}`)));
        const address = HEAD + btoa(`/* cafeicc font: ${name} | ${parts.map((part) => part.name).join(', ')} */\n${css.join('\n')}`);
        if (app.styling !== game) return false; // another project was opened meanwhile
        const old = at(name);
        if (old < 0) app.customFonts.push(address);
        else {
            document.getElementById(app.customFonts[old])?.remove();
            app.customFonts[old] = address;
        }
        document.head.appendChild(Object.assign(document.createElement('link'), { id: address, rel: 'stylesheet', crossOrigin: 'anonymous', href: address }));
        app.googleFonts = app.googleFonts.filter((x) => x !== name);
        return true;
    } catch (error) {
        console.warn(`The font ${name} stays a link:`, error);
        return false;
    }
}

const chosen = new Set<string>();
/** The font, now from Google, and as soon as it is here from the project. */
export function useFonts(names: string[]) {
    for (const name of names) {
        loadFont(name);
        if (!textFonts.includes(name)) textFonts.push(name);
        if (at(name) >= 0) continue;
        if (!app.googleFonts.includes(name)) app.googleFonts.push(name);
        chosen.add(name);
        void embedFont(name);
    }
}
/** For the editor alone: with all letters, also those the game does not have yet. */
export function loadFont(name: string) {
    const id = name.replace(/ /g, '+');
    if (document.getElementById(id)) return;
    document.head.appendChild(Object.assign(document.createElement('link'), { id, rel: 'stylesheet', crossOrigin: 'anonymous', href: `https://fonts.googleapis.com/css2?family=${id}&display=swap` }));
}
/** After a project was opened: its own fonts are in the lists of the editor. */
export function listFonts() {
    for (const address of app.customFonts ?? []) {
        const name = insideOf(address)?.name;
        if (!name) continue;
        if (!textFonts.includes(name)) textFonts.push(name);
        loadFont(name);
    }
}

/** Before saving: fonts tried on and left are dropped, letters written since are added. Only for fonts that came by `useFonts`. */
export function tidyFonts(): Promise<unknown> | undefined {
    const mine = [...app.customFonts.map((address) => insideOf(address)?.name), ...app.googleFonts.filter((name) => chosen.has(name))].filter(Boolean) as string[];
    if (!mine.length) return;
    // Any place that names it: a look of its own, the CSS of the author, HTML in a text.
    const { customFonts, googleFonts, ...rest } = app;
    const all = JSON.stringify(rest, (key, value) => typeof value === 'string' && (value.startsWith('data:') || value.length > 200000) ? '' : value);
    const isUsed = (name: string) => all.includes(name);
    app.customFonts = customFonts.filter((address) => isUsed(insideOf(address)?.name ?? '') || !insideOf(address));
    app.googleFonts = googleFonts.filter((name) => !chosen.has(name) || isUsed(name));
    return Promise.race([Promise.all(mine.filter(isUsed).map(embedFont)), new Promise((done) => setTimeout(done, 8000))]);
}

/** A name, the address of a font's page, or the code Google gives for a site. */
export function fontNameIn(text: string) {
    const link = text.match(/fonts\.google\.com\/(?:noto\/)?(?:specimen|share)\/([^/?#\s"']+)/) ?? text.match(/[?&](?:family|selection\.family)=([^:&"'|]+)/);
    try {
        return (link ? decodeURIComponent(link[1]) : text).replace(/[+_\s]+/g, ' ').trim();
    } catch {
        return '';
    }
}
