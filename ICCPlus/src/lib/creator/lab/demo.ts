// The demo: a short game in which every row shows one thing the editor can do; the note above the row names it. Built with the
// same functions the editor uses, so it is always a valid project. Rows can be copied from here into another game (shared-clip.ts).
import { app, pointTypeMap, wordMap } from '$core/store/state/app.svelte';
import type { Addon, Choice, Row, SelectableAddon } from '$core/store/types';
import { addPoint, addPrice, editWords, insertAddons, setStart } from '$lib/store/editor/objects';
import { forgetSteps, paintOver } from '$lib/store/editor/paint.svelte';
import { nameIds } from '$lib/store/editor/readable-ids';
import { addChoice, createNewRow } from '$lib/store/editor/rows';
import { wordsFor } from '$lib/store/editor/requirements';
import { readRules } from '$lib/store/editor/rule-text';
import { textFonts } from '$lib/store/editor/state.svelte';
import { LOOKS, styleOf, useFonts } from './looks';

const scene = (body: string, glow = '#3a4f86', width = 480, height = 300) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><defs><radialGradient id="g" cx=".5" cy=".4" r=".8"><stop stop-color="${glow}"/><stop offset="1" stop-color="#0b1020"/></radialGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/>${body}</svg>`.replace(/\s*\n\s*/g, ''))}`;
const stars = (count: number, width = 480, height = 170) => Array.from({ length: count }, (_, i) => `<circle cx="${(i * 137 + 23) % width}" cy="${(i * i * 31 + 11) % height}" r="${i % 4 ? 1 : 1.8}" fill="#fff3d0" opacity="${i % 3 ? .6 : 1}"/>`).join('');
const pine = (x: number, y: number, s: number, color: string) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${color}" d="M0-100L-16-62L-9-64L-28-28L-15-31L-38 8H-5V24H5V8H38L15-31L28-28L9-64L16-62Z"/>`;
const moon = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="#f0d48a" opacity=".14"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f6e3b0"/><circle cx="${x - r * .3}" cy="${y - r * .2}" r="${r * .2}" fill="#e3c98a"/><circle cx="${x + r * .35}" cy="${y + r * .3}" r="${r * .14}" fill="#e3c98a"/>`;
const glowing = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r * 4}" fill="#ffd36b" opacity=".18"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9a8"/>`;

const PICTURES = {
    cover: scene(stars(60, 1200, 210) + moon(840, 110, 58)
        + '<path fill="#1d2a50" d="M0 230L170 130L300 215L470 110L640 225L800 160L960 230L1100 150L1200 210V400H0Z"/><path fill="#c9a24a" opacity=".5" d="M700 322H985L880 330L960 340L760 344L905 356L690 362L800 346L730 334Z"/>'
        + Array.from({ length: 26 }, (_, i) => pine(i < 14 ? i * 42 : 1200 - (i - 14) * 27, 345 + i % 3 * 12, .75 + i * 7 % 5 / 7, '#0a1226')).join('') + '<path fill="#070c1a" d="M0 350Q300 320 620 372T1200 345V400H0Z"/>', '#31467e', 1200, 400),
    forest: scene(stars(16) + [[60, 1.7], [150, 1.35], [345, 1.4], [430, 1.8]].map(([x, s]) => pine(x, 262, s, '#0c1730')).join('') + '<path fill="#070d1c" d="M0 262Q240 236 480 262V300H0Z"/>' + [[215, 205, 4], [262, 160, 3], [300, 222, 5], [180, 250, 3], [250, 246, 4]].map(([x, y, r]) => glowing(x, y, r)).join(''), '#2f5a63'),
    river: scene(stars(22) + moon(240, 82, 34) + '<path fill="#16254a" d="M0 170L120 130L220 168L330 122L480 170V190H0Z"/><path fill="#1b3a63" d="M0 178H480V300H0Z"/><path fill="#f0d48a" opacity=".55" d="M205 190H275L250 200L290 212H195L230 224L180 240H300L260 252L310 270H170L215 236L190 214L225 202Z"/><path fill="#0a1226" d="M300 232Q352 262 414 228L400 252Q354 268 316 252ZM352 236V166L392 226Z"/>'),
    mill: scene(stars(18) + '<path fill="#131f40" d="M0 246Q240 190 480 246V300H0Z"/><path fill="#0a1226" d="M206 252L222 128H262L278 252ZM216 130L242 100L268 130Z"/><rect x="233" y="196" width="18" height="24" rx="9" fill="#ffd98a"/><g fill="none" stroke="#c9b27a" stroke-width="5" transform="rotate(24 242 126)"><path d="M242 126V38M242 126V214M242 126H154M242 126H330"/><path stroke-width="12" opacity=".55" d="M250 48V104M234 148V204M164 118H220M264 134H320"/></g>', '#4b3f6d'),
    lantern: scene('<circle cx="240" cy="165" r="118" fill="#ffd36b" opacity=".16"/><circle cx="240" cy="165" r="72" fill="#ffd36b" opacity=".2"/><g fill="none" stroke="#c9a24a" stroke-width="7"><path d="M205 92Q240 40 275 92"/><path d="M200 108H280L292 222H188Z" fill="#3a3014"/></g><path fill="#c9a24a" d="M196 94H284V110H196ZM182 220H298V236H182Z"/><path fill="#ffe9a8" d="M240 134Q268 172 254 194Q240 210 226 194Q212 172 240 134Z"/>'),
    key: scene('<g fill="none" stroke="#dfe6f5" stroke-width="14" transform="rotate(-32 240 150)"><circle cx="165" cy="150" r="38"/><path d="M203 150H345M312 150V182M338 150V176"/></g>' + stars(9)),
    bread: scene('<ellipse cx="240" cy="222" rx="130" ry="14" fill="#060a15" opacity=".6"/><path fill="#b8743a" d="M112 196Q108 116 240 112Q372 116 368 196Q366 220 240 220Q114 220 112 196Z"/><path fill="none" stroke="#f0c58a" stroke-width="10" stroke-linecap="round" d="M176 144L200 182M228 134L250 176M282 138L302 176"/>', '#5b4a3a'),
    letter: scene('<g transform="rotate(-6 240 150)"><path fill="#efe3c8" d="M130 90H350V214H130Z"/><path fill="none" stroke="#a98755" stroke-width="5" d="M130 90L240 168L350 90M130 214L212 148M350 214L268 148"/><circle cx="240" cy="168" r="17" fill="#8e1f2c"/></g>', '#4d3350'),
    candles: scene([[120, 150], [200, 112], [280, 134], [360, 164]].map(([x, y]) => `<rect x="${x - 15}" y="${y}" width="30" height="${244 - y}" rx="5" fill="#efe3c8"/><path fill="#ffd36b" d="M${x} ${y - 46}Q${x + 20} ${y - 14} ${x} ${y - 4}Q${x - 20} ${y - 14} ${x} ${y - 46}Z"/><circle cx="${x}" cy="${y - 22}" r="44" fill="#ffd36b" opacity=".16"/>`).join('') + '<path fill="#0a1226" d="M70 242H410V262H70Z"/>', '#4a3a2a'),
    owl: scene(stars(14) + '<path fill="#0a1226" d="M60 236Q240 222 420 240V254Q240 238 60 250Z"/><path fill="#8b6b4a" d="M182 104L200 122Q240 104 280 122L298 104Q312 236 240 240Q168 236 182 104Z"/><path fill="#c9a679" d="M206 176Q240 160 274 176Q272 230 240 232Q208 230 206 176Z"/><g fill="#ffe9a8"><circle cx="216" cy="148" r="19"/><circle cx="264" cy="148" r="19"/></g><g fill="#12182b"><circle cx="218" cy="149" r="9"/><circle cx="262" cy="149" r="9"/></g><path fill="#e0a526" d="M240 158L249 172H231Z"/>'),
    ferryman: scene(moon(350, 74, 24) + '<path fill="#1b3a63" d="M0 214H480V300H0Z"/><path fill="#0a1226" d="M110 206Q240 262 372 204L350 238Q240 266 132 238Z"/><path fill="#26345e" d="M206 214Q206 118 238 104Q272 118 272 214Z"/><path fill="#0b1020" d="M222 140Q238 116 256 140Q252 164 238 166Q226 164 222 140Z"/><path stroke="#8b6b4a" stroke-width="6" d="M296 88L276 262"/>' + glowing(128, 178, 7)),
    cat: scene(stars(10) + '<path fill="#0a1226" d="M0 236H480V300H0Z"/><path fill="#3b3550" d="M196 236Q186 158 222 140L216 104L238 122H254L276 104L270 142Q300 170 292 236ZM290 226Q350 226 344 172Q360 176 358 206Q348 246 290 238Z"/><g fill="#c8f08a"><ellipse cx="233" cy="142" rx="6" ry="8"/><ellipse cx="258" cy="142" rx="6" ry="8"/></g>', '#4b3f6d'),
    gate: scene(stars(16) + '<path fill="#1d2a50" d="M0 246H480V300H0Z"/><circle cx="240" cy="158" r="66" fill="#f6e3b0"/><circle cx="240" cy="158" r="100" fill="#f0d48a" opacity=".16"/><path fill="none" stroke="#c9b27a" stroke-width="17" d="M150 254V158A90 90 0 0 1 330 158V254"/><path fill="none" stroke="#7d6a3e" stroke-width="5" d="M174 254V158A66 66 0 0 1 306 158V254M240 92V254"/>'),
    garden: scene(moon(110, 70, 22) + '<path fill="#143524" d="M0 206Q240 172 480 206V300H0Z"/>' + Array.from({ length: 15 }, (_, i) => `<path stroke="#3f7d56" stroke-width="3" d="M${36 + i * 30} 262V${222 + i % 3 * 8}"/><circle cx="${36 + i * 30}" cy="${216 + i % 3 * 8}" r="8" fill="${['#f0d48a', '#d58ab0', '#a8c8ff'][i % 3]}"/>`).join('') + '<path fill="#7d88a8" d="M196 226H284L276 262H204Z"/><path fill="none" stroke="#8b6b4a" stroke-width="7" d="M206 226V166H274V226"/><path fill="#8b6b4a" d="M190 170L240 134L290 170Z"/>', '#2f5a63'),
};

type Card = { title: string; text?: string; image?: keyof typeof PICTURES; moonlight?: number; courage?: number; rules?: string; more?: Partial<Choice>; addons?: Partial<SelectableAddon>[] };
type Scene = { title: string; text: string; note: string; cards?: Card[]; rules?: string; more?: Partial<Row> };
const NAME = '[your name]';
const SCENES: Scene[] = [
    { title: 'The last dream', text: 'The moon is sinking, and this dream ends with it. Take what you can carry, wake whom you trust, and find the gate before dawn.', note: 'A picture and a text, no cards',
        more: { image: PICTURES.cover } },
    { title: 'Where do you open your eyes?', text: 'Choose one.', note: 'Only one can be taken: Allowed Choices', more: { allowedChoices: 1, objectWidth: 'col-md-4' }, cards: [
        { title: 'The forest', text: 'Fireflies drift between the pines. Somewhere an owl laughs.', image: 'forest', courage: -1 },
        { title: 'The river', text: 'A boat waits, though nobody has called for it.', image: 'river', moonlight: -2 },
        { title: 'The old mill', text: 'The blades turn. There is no wind.', image: 'mill', courage: -1 }] },
    { title: 'What is in your pockets?', text: 'Everything costs a little moonlight. Old burdens give some back.', note: 'Prices: the tag on the toolbar', more: { objectWidth: 'col-md-3' }, cards: [
        { title: 'A lantern', text: 'It burns without oil.', image: 'lantern', moonlight: 4, courage: -1 },
        { title: 'A silver key', text: 'You do not remember the door.', image: 'key', moonlight: 5 },
        { title: 'Warm bread', text: 'Good company needs bread.', image: 'bread', moonlight: 2 },
        { title: 'A letter you never sent', text: 'It is heavier than it looks.', image: 'letter', moonlight: -4, courage: 1 }] },
    { title: 'Light a few candles', text: 'As many as you dare.', note: 'Can be taken several times', more: { objectWidth: 'col-md-6', rowJustify: 'center' }, cards: [
        { title: 'Candles', text: 'Each one makes the dark a step smaller.', image: 'candles', moonlight: 1, courage: -1,
            more: { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesMinus: 0, numMultipleTimesPluss: 4, initMultipleTimesMinus: 0, multipleUseVariable: 0 } }] },
    { title: 'Who walks with you?', text: 'Not everyone lives everywhere.', note: 'The key on a card: when it can be taken', more: { objectWidth: 'col-md-3' }, cards: [
        { title: 'The owl', text: 'Knows every path, and tells you after you missed it.', image: 'owl', rules: '"The forest"' },
        { title: 'The ferryman', text: 'Asks for no coin. Only for bread.', image: 'ferryman', rules: '"The river"\n"Warm bread"' },
        { title: 'The miller’s cat', text: 'Follows whoever has a light.', image: 'cat', rules: '"The old mill"\n"A lantern" or "Candles"' },
        { title: 'Nobody', text: 'Your own steps are company enough.', courage: -2, rules: 'not "The owl"\nnot "The ferryman"\nnot "The miller’s cat"' }] },
    { title: 'The moon gate', text: 'It opens for the brave, or for those who have the key.', note: 'Needs points, or a choice', more: { objectWidth: 'col-md-6', rowJustify: 'center' }, cards: [
        { title: 'Open the gate', text: 'It is warm to the touch.', image: 'gate', rules: 'Courage >= 4 or "A silver key"' }] },
    { title: 'Behind the gate', text: 'A garden you have known all your life and never seen.', note: 'The whole row waits for the gate', rules: '"Open the gate"', more: { objectWidth: 'col-md-6', rowJustify: 'center' }, cards: [
        { title: 'The garden', text: 'What do you do there?', image: 'garden', addons: [
            { title: 'Drink from the well', text: 'It tastes of the first morning.' }, { title: 'Leave the letter', text: 'Someone will read it here.' }] }] },
    { title: 'Before you wake', text: 'The moon has one question.', note: 'The player writes a word, texts use it', more: { objectWidth: 'col-md-6', rowJustify: 'center' }, cards: [
        { title: 'Say your name', text: `“Good night, ${NAME},” says the moon. “You will not remember me.”`, more: { textfieldIsOn: true, customTextfieldIsOn: true, idOfTheTextfieldWord: NAME, wordPromptText: 'What does the moon call you?', wordChangeSelect: '', wordChangeDeselect: 'stranger' } }] },
    { title: 'What you remember in the morning', text: 'All of it, for once.', note: 'Shows what was taken; painted on its own', more: { isResultRow: true, objectWidth: 'col-md-3', allowedChoices: 0, resultGroupId: '' } },
];

export function buildDemo() {
    const look = LOOKS.find((x) => x.name === 'Midnight gold')!, morning = LOOKS.find((x) => x.name === 'Parchment')!;
    Object.assign(app.styling, styleOf(look), { rowMargin: 14, objectImageWidth: 100, rowImageWidth: 100 });
    useFonts([...look.fonts, ...morning.fonts], textFonts);
    for (const [name, start] of [['Moonlight', 10], ['Courage', 0]] as const) {
        const point = addPoint(), words = editWords(point);
        words.rename(name);
        setStart(point, start);
    }
    const [moonlight, courage] = app.pointTypes.slice(-2);
    app.words.push({ id: NAME, replaceText: 'stranger' });
    wordMap.set(NAME, app.words[app.words.length - 1]);

    const later: [Row | Choice, string][] = [];
    for (const { title, text, note, cards = [], rules, more } of SCENES) {
        createNewRow(-1);
        const row = app.rows[app.rows.length - 1];
        Object.assign(row, { title, titleText: text, editorNote: note, ...more });
        if (rules) later.push([row, rules]);
        for (const { title, text = '', image, moonlight: light, courage: heart, rules, more, addons = [] } of cards) {
            addChoice(row);
            const card = row.objects[row.objects.length - 1];
            Object.assign(card, { title, text, image: image ? PICTURES[image] : '', ...more });
            if (light) addPrice(card, moonlight.id, light);
            if (heart) addPrice(card, courage.id, heart);
            if (rules) later.push([card, rules]);
            insertAddons(row, card, addons.map((addon) => ({ id: '', image: '', template: 1, requireds: [], scores: [], groups: [], isActive: false, isSelectable: true, parentId: '', multipleUseVariable: 0, selectedThisManyTimesProp: 0, ...addon }) as unknown as Addon));
            if (addons.length > 1) later.push([card.addons[1] as unknown as Choice, '"A letter you never sent"']);
        }
    }
    nameIds();
    for (const [item, rules] of later) {
        item.requireds.push(...readRules(rules));
        for (const req of item.requireds) if (req.type === 'id' && req.required && !('objects' in item)) Object.assign(req, wordsFor(req), { showRequired: true });
    }
    const last = app.rows[app.rows.length - 1];
    paintOver('row', { row: last }, { ...styleOf(morning), bgColorIsOn: true, rowMargin: 14, rowBodyMarginSides: 0, rowBodyMarginBottom: 0 });
    forgetSteps(); // the demo as it comes is not a step to take back
    pointTypeMap.set(moonlight.id, moonlight);
}
