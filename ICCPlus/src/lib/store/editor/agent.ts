// Settings by an AI of the user's choice: a task to copy into its chat, and its answer pasted back. Nothing is sent from here.
import { app } from '$core/store/state/app.svelte';
import { plainText } from '$core/store/text/html';
import { ROLES, readPalette, type Palette } from './palette';

export type LookAnswer = { palette: Partial<Palette>; fonts: { title?: string; text?: string }; corners?: number };

export function lookTask(wish: string): string {
    const s = app.styling;
    const now = { palette: readPalette(s), fonts: { title: s.objectTitle, text: s.objectText }, corners: s.objectBorderRadiusTopLeft ?? 0 };
    const rows = app.rows.map((row) => plainText(row.title)).filter(Boolean).slice(0, 15), cards = app.rows.flatMap((row) => row.objects.map((card) => plainText(card.title))).filter(Boolean).slice(0, 25);
    return `Choose the look of an interactive CYOA: a page with rows of cards the player takes, and a bar with points at the bottom.

What I want: ${wish.trim() || 'a look that fits the game; surprise me, but keep it easy to read'}
${rows.length ? `Rows of the game: ${rows.join('; ')}\n` : ''}${cards.length ? `Some of its cards: ${cards.join('; ')}\n` : ''}
The look now:
${JSON.stringify(now)}

Answer with one JSON object of the same form and nothing else:
- palette: seven colors as #rrggbb. page = background, card = a card, title and text = the words on a card, accent = borders and prices, taken = a card the player has taken, bar = the bar with points.
- fonts: names from Google Fonts, one for titles, one for long texts.
- corners: how round the cards are, 0 to 40.

Rules: text on card needs a contrast of at least 4.5 to 1 (WCAG), title on card at least 3 to 1. taken must differ from card at a glance, in lightness too, not only in hue. Large areas (page, card) stay quiet; the strong color is the accent. The text font must be easy to read in long paragraphs. Leave out what should stay as it is.`;
}

/** Reads the answer, also from the middle of a chat message. Says in words what is wrong with it. */
export function readLook(answer: string): LookAnswer {
    const from = answer.indexOf('{'), to = answer.lastIndexOf('}');
    let data: any;
    try { data = JSON.parse(answer.slice(from, to + 1)); } catch { throw new Error('No settings in this text. Paste the whole answer, with its { and }.'); }
    const palette: Partial<Palette> = {}, fonts: LookAnswer['fonts'] = {};
    for (const [role, color] of Object.entries(data.palette ?? {})) {
        if (!(ROLES as readonly string[]).includes(role)) continue;
        const hex = String(color).trim().toLowerCase(), long = /^#[0-9a-f]{3}$/.test(hex) ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex;
        if (!/^#[0-9a-f]{6}$/.test(long)) throw new Error(`${role}: "${String(color).slice(0, 30)}" is not a color like #a1b2c3.`);
        palette[role as keyof Palette] = long;
    }
    for (const of of ['title', 'text'] as const) {
        const name = data.fonts?.[of];
        if (name === undefined) continue;
        if (typeof name !== 'string' || !/^[\w][\w -]{0,50}$/.test(name)) throw new Error(`The font of the ${of} is not a name of a font.`);
        fonts[of] = name.trim();
    }
    const corners = data.corners === undefined ? undefined : Number(data.corners);
    if (corners !== undefined && !(corners >= 0 && corners <= 100)) throw new Error('corners has to be a number from 0 to 40.');
    if (!Object.keys(palette).length && !Object.keys(fonts).length && corners === undefined) throw new Error('No colors, fonts or corners in this answer.');
    return { palette, fonts, corners };
}
