// The look of a game by an AI of the user's choice: a task to copy into its chat, its answer pasted back, a picture of what came out.
// The answer is data (colors, fonts, a skin of SVG frames), never code: agent -> readLook -> the same fields the panel turns by hand.
import { app } from '$core/store/state/app.svelte';
import { plainText } from '$core/store/text/html';
import { ROLES, problems, readPalette, type Palette } from './palette';
import { BLOCKS, COLORS, DANCES, SIDES, SIZES, STRIPS, STYLES } from './pieces';
import { ARTS } from './stickers';
import { HOVERS, LOCKEDS, PICTURES, PLACES, SHAPES, TAKENS, WHENS, type Skin } from './skin';
import { brokenSeams, readSkin } from './skin-read';

export type LookAnswer = { palette: Partial<Palette>; fonts: { title?: string; text?: string }; corners?: number; /** Only the parts the answer names; null takes a part off. */ skin?: Partial<Skin>; without?: string[] };

const FORM = `- palette: colors as #rrggbb. page = background, card = a card, title and text = the words on a card, accent = prices, border = quiet lines, taken = a card the player has taken, bar = the bar with points. rowTitle = titles of the rows, which stand on the page: only where title cannot be read there, as with light cards on a dark page.
- fonts: names from Google Fonts, one for titles, one for long texts.
- corners: how round plain cards are, 0 to 40 px. Not needed with skin.corner.
- skin: what is drawn around the cards. Every part may be left out:
  corner {shape: ${SHAPES.join(' | ')}, size: px}. The card itself is cut to this shape. fold: a corner of the paper turned over; tab: a folder with its tab (size: its height); arch: a vault above.
  pieces: up to 16 ready parts, the later ones on top; the author can turn each by hand, so prefer them to a drawing where they are enough. Colors: ${COLORS.join(' | ')} (follow the palette and the state of the card) or #rrggbb.
    {kind: 'line', style: ${STYLES.join(' | ')}, at: px inwards from the edge, width, color, second: color between stripes, third: color of every other stripe if they are of two colors, sides: [${SIDES.join(' | ')}], x, y}: follows the shape of the card. Without sides it goes all around; drips and icicles hang from the top (sides: ['bottom'] lets them hang below the card, like blood), width is the length of the longest, 14 to 30. rope, stripe, zigzag, wave need a width of 7 to 14, barbed 12 to 20. x, y move it: sides ['right', 'bottom'] at half its width, moved by its width, is a hard comic shadow.
    {kind: 'sticker', art, at: [${PLACES.join(' | ')}], size, x, y: px inwards, turn, color, edge: px, edgeColor, when, dance: ${DANCES.join(' | ')}}. art: ${Object.keys(ARTS).join(', ')}, or text:★ with any sign or emoji.
    {kind: 'sprinkle', arts: [], colors: [], count: 1 to 24, size, edge, edgeColor, seed, dance}: many small ones along the edge.
    {kind: 'pattern', art: a drawing or ${BLOCKS.join(' | ')}, size, gap, color, opacity: percent}: on the card, faint.
    Any piece may say on: ${SIZES.join(' | ')}, or a list of them: small are cards with a title alone ("Next"), large are wide ones, a whole row for a story: give them more detail (they are drawn 1.3 to 1.5 times larger) and small ones less. Without it a piece is on all.
  variants: up to 9 more lists of pieces. The cards of a row take turns, so the same drawing does not stand there six times: keep the lines, move and change the stickers.
  isVaried: true lets the stickers lie differently from card to card by itself. tilt: 0 to 8, degrees the cards lean, each its own way.
  fills: up to 7 colors for the cards that are taken, in turns.
  strips {title, between, bar}: decorations under the titles, between the rows, on the edge of the points bar. Each {line: ${STRIPS.join(' | ')}, bead, middle, ends: art, color, second: color of the line, size: px high, width: percent, edge, edgeColor}.
  frame {svg, width, out, isRepeated, taken, locked}. svg is a square viewBox="0 0 300 300", used in nine parts: the four corners of 100 x 100 keep their form and are shown "width" px large (24 to 60 looks good), the strips between them STRETCH to any length. So put everything with a form into the corners; between them (100 to 200) draw only straight lines along the side, at the same distance from the edge as in the corners, so that they meet. The middle stays empty: the text is there. out = px the frame stands out of the card, for spikes and leaves. isRepeated: true repeats the strips instead, for dashes and beads. taken and locked are other SVGs for such cards; usually not needed, because {line} changes its color by itself.
  inside: px of room between the edge and the text, 4 to 20. Raise it if the frame lies on the words.
  ornaments: up to 8 of {svg, at: ${PLACES.join(' | ')}, size: px, x, y: px from there inwards (from the middle of a side: to the right and down), when: ${WHENS.join(' | ')}}. Small pictures ON the edge: a gem, a seal, a skull. viewBox="0 0 40 40".
  texture {svg, size: px}: a seamless tile on the cards, very faint.
  picture {shape: ${PICTURES.join(' | ')}, amount: 0 to 60}: the form of the pictures in cards.
  effects {hover: ${HOVERS.join(' | ')}, taken: ${TAKENS.join(' | ')}, locked: ${LOCKEDS.join(' | ')}, glow: px}.
  divider {svg, width, height}: under the title of a row. bar {svg, width, height}: a strip repeated along the upper edge of the points bar, 6 to 14 px high.
  lines {usual, second, hover, taken, locked}: colors of the lines, only if the palette's do not fit.
  css: for what the fields above cannot say. Selectors: .choice (a card; .choice-selected taken, .choice-disabled locked), .row-header (heading of a row), .pointBar. Styles of the game are inline, so use !important. No position: fixed, no @import, no url() from outside.`;

const RULES = `Colors in the SVGs: write {line} {line2} {glow} {card} {page} {accent} {taken} instead of codes. The editor puts the palette there, and {line} turns brighter on a card that is taken. A few fixed colors are fine where a thing has its own (blood, gold leaf).
SVG: xmlns="http://www.w3.org/2000/svg", single quotes for attributes so the JSON stays valid, no scripts, no <image>, no text. Under 6000 characters each. <use>, gradients and transforms are welcome; draw one corner in a <g id='c'> and mirror it with <use href='#c' transform='matrix(-1 0 0 1 300 0)'/>. Motion (<animate>, @keyframes) only in ornaments and only if it says something; blur filters are slow on phones.
Cards are 150 to 1300 px wide and 60 to 900 px high, with a picture on top or without; the same frame has to hold on all of them and on a phone.
Text on card needs a contrast of at least 4.5 to 1 (WCAG), title on card at least 3 to 1. taken must differ from card at a glance, in lightness too. Large areas (page, card) stay quiet; the strong color is the accent. The text font must be easy to read in long paragraphs.
Be bold in the drawing: a frame that belongs to THIS game, not a rounded rectangle with a glow.`;

export function lookTask(wish: string): string {
    const s = app.styling;
    const now = { palette: readPalette(s), fonts: { title: s.objectTitle, text: s.objectText }, corners: s.objectBorderRadiusTopLeft ?? 0, ...(app.editorSkin ? { skin: app.editorSkin } : {}) };
    const rows = app.rows.map((row) => plainText(row.title)).filter(Boolean).slice(0, 15), cards = app.rows.flatMap((row) => row.objects.map((card) => plainText(card.title))).filter(Boolean).slice(0, 25);
    return `Design the look of an interactive CYOA: a page with rows of cards the player takes, and a bar with points at the bottom. You change only the look, by filling in a form; the texts and rules of the game are not yours to touch.

What I want: ${wish.trim() || 'a look that fits the game; surprise me, but keep it easy to read'}
${rows.length ? `Rows of the game: ${rows.join('; ')}\n` : ''}${cards.length ? `Some of its cards: ${cards.join('; ')}\n` : ''}
The look now:
${JSON.stringify(now)}

Answer with one JSON object of this form and nothing else. Leave out what should stay as it is; null takes a part of the skin off.
${FORM}

${RULES}

If you can open web pages: the player's side of such a game can be seen on https://cyoa.cafe. I will show you a picture of the result; expect to correct it once or twice.`;
}

/** What to say with the picture of the result. */
export function againTask(wish: string, more: string[] = []): string {
    const seen = [...problems(readPalette(app.styling)).map((x) => x.text), ...more].map((text) => `- ${text}`).join('\n');
    return `This is how it looks: a usual, a taken and a locked card, a low one, a wide one, and the same on a phone (see the picture).
${wish.trim() ? `Change this: ${wish.trim()}` : 'Look at it closely: do lines meet between the corners and the sides? Does the frame lie on words? Is a taken card clear at a glance? Is it as good as it could be? Correct what is not.'}
${seen ? `The editor noticed:\n${seen}\n` : ''}Answer with one JSON object again, only with the parts you change.`;
}

/** What is wrong with the drawing itself. */
export async function skinProblems(skin: Skin | undefined): Promise<string[]> {
    const found: string[] = [];
    for (const [name, frame] of [['frame', skin?.frame], ['head', skin?.head]] as const) {
        const seams = frame && !frame.isRepeated ? await brokenSeams(frame.svg) : [];
        if (seams.length) found.push(`${name}: the lines break between ${seams.length > 3 ? `${seams.slice(0, 3).join(', ')} and ${seams.length - 3} more` : seams.join(', ')}. What is drawn in one corner has to be mirrored to the others, and its lines have to end where those of the side begin.`);
    }
    return found;
}

/** JSON as chats give it: with words around it, sometimes with real line breaks inside an SVG. */
function parse(answer: string): any {
    const text = answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1);
    for (const one of [text, text.replace(/[\r\n\t]+/g, ' ')]) try { return JSON.parse(one); } catch { /* the next way */ }
    let why = '';
    try { JSON.parse(text.replace(/[\r\n\t]+/g, ' ')); } catch (e) { why = (e as Error).message; }
    throw new Error(answer.includes('{') && answer.includes('}') ? `The JSON is broken: ${why.slice(0, 140)}. Is the answer whole?` : 'No settings in this text. Paste the whole answer, with its { and }.');
}

/** Reads the answer, also from the middle of a chat message. Says in words what is wrong with it. */
export function readLook(answer: string): LookAnswer {
    const data = parse(answer);
    const palette: Partial<Palette> = {}, fonts: LookAnswer['fonts'] = {};
    for (const [role, color] of Object.entries(data.palette ?? {})) {
        if (role !== 'rowTitle' && !(ROLES as readonly string[]).includes(role)) continue;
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
    const parts = data.skin && typeof data.skin === 'object' ? Object.entries(data.skin) : [];
    const without = parts.filter(([, value]) => value === null).map(([key]) => key);
    const skin = parts.length ? readSkin(Object.fromEntries(parts.filter(([, value]) => value !== null))) as Partial<Skin> : undefined;
    if (skin && !data.skin.name) delete skin.name;
    if (!Object.keys(palette).length && !Object.keys(fonts).length && corners === undefined && !skin) throw new Error('No colors, fonts or frames in this answer.');
    return { palette, fonts, corners, ...(skin ? { skin, without } : {}) };
}
