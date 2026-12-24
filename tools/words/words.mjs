// The words of the editor (src/lib/words): what is there to translate, what is missing, and the translation by Claude Code.
//   node tools/words/words.mjs                 what every language misses or no longer needs
//   node tools/words/words.mjs fill ko ja      translate what is missing (`claude -p`, the subscription of who runs it), drop what is not needed
//   node tools/words/words.mjs list            all English texts
//   node tools/words/words.mjs pseudo          xx.json, every text in ⟦ ⟧: what has none on the page is not translated (localStorage 'brew-language' = xx)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { isMine, translate } from './plugin.mjs';

const require = createRequire(import.meta.url), ts = require('typescript'), { parse } = require('svelte/compiler');
const SRC = path.resolve(import.meta.dirname, '../../ICCPlus/src/lib'), WORDS = path.join(SRC, 'words');
/** How the author is spoken to, and other habits of ours. */
const STYLE = { ru: 'Say «ты», never «вы». A dash is short, with spaces: – .', ko: 'Use the polite 해요 style in sentences, plain nouns on buttons.' };
const NAMES = { ko: 'Korean', zh: 'Simplified Chinese', es: 'Spanish', de: 'German', fr: 'French', ru: 'Russian', pt: 'Brazilian Portuguese', hi: 'Hindi', ja: 'Japanese' };
// What tables hold: properties of these names, and the lists of these files. `t` gets them as a variable.
const PROPS = ['name', 'label', 'what', 'help', 'text', 'unit', 'title', 'hint', 'why', 'one', 'group', 'kind', 'note', 'wordPromptText'];
const isText = (s) => !/^M[\d. -]+[a-zA-Z\d]/.test(s) && !/^Ctrl\+/.test(s) && (/^(\d+[.:] )?[+“"A-Z][^{};=<>]*[a-z]/.test(s) || /^(\d: )?[a-z“][a-z’“”,]* [^{};=<>#/]*$/i.test(s));
// Words made of the names in the code, and the few a rule above does not see.
const ALSO = `variable|settings|parts|place|look|price|requirement|dialogue|picture|text|points|groups|words|variables|sounds|look of the game|shared requirements|row|card|group|word|point|id|times|sec|ms|usual|small|large|more than|at least|exactly|at most|less than|not|Undone|Redone|Any of|All of|None of|Snow|Rain|Petals|Leaves|Sparks|Fireflies|Bubbles|Stars|Fog|scene|Coins|Karma|Cost:|Gain:|Required:|Incompatible with:| or `.split('|').concat(
    ['Fill', 'Border', 'Border of the picture', 'Title', 'Text', 'Prices and requirements', 'Titles of parts', 'Texts of parts'].map((name) => `${name}: another color`));
/** The one table outside of the editor. */
const LOADERS = '../../../core/loader/styles.ts';
const LISTS = [[LOADERS], ['creator/lab/LoosePanel.svelte'], ['creator/lab/TextTools.svelte'], ['creator/lab/Strips.svelte'], ['creator/lab/Pieces.svelte'], ['creator/lab/Skins.svelte'], ['store/editor/skin.ts'], ['store/editor/pieces.ts'], ['store/editor/strips.ts'], ['store/editor/loose.ts'], ['store/editor/deeds.ts'], ['store/editor/text-styles.ts', 'store/editor/palette.ts']].map(([x]) => x);

// Windows that are only there with ?classic or wait to be deleted.
const OLD = /\/(StudioNav|StartCard|AskLogic|FormDrawer|RowHeading|DesignHint|CopyTask|LookSheet|TemplatePre\w*)\.svelte$/;
/** The notes of the lab are read by who makes the editor, not by its users. */
const HAS_LAB = ['ru', 'xx'];

/** Tables without names. */
const WHOLE = /creator\/options\.ts$|creator\/lab\/(fields|look-fields|skins|bar\.svelte|notes)\.ts$|store\/editor\/palette\.ts$/;
/** What stands in the markup itself as a list or is given to a snippet. */
function inMarkup(code, found) {
    const go = (node, isIn) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) return node.forEach((one) => go(one, isIn));
        if (isIn && node.type === 'Literal' && typeof node.value === 'string' && isText(node.value)) found.add(node.value);
        for (const key in node) if (key !== 'loc' && key !== 'instance') go(node[key], isIn || node.type === 'RenderTag' || (node.type === 'EachBlock' && key === 'expression'));
    };
    go(parse(code, { modern: true }), false);
}

export function collect(id = '') {
    const found = new Set(ALSO), counted = new Map();
    const files = ['creator', 'creator/lab', 'store/editor'].flatMap((dir) => fs.readdirSync(path.join(SRC, dir)).filter((x) => /\.(svelte|ts)$/.test(x)).map((x) => `${dir}/${x}`)).concat(LOADERS);
    for (const file of files) {
        if (OLD.test(file) || (/\/(notes\.ts|LabPanel\.svelte)$/.test(file) && !HAS_LAB.includes(id))) continue;
        const code = fs.readFileSync(path.join(SRC, file), 'utf8');
        if (!file.startsWith('store') && !isMine('/' + file) && file.endsWith('.svelte')) continue;
        if (isMine('/' + file)) { inMarkup(code, found); translate(code, (text) => found.add(text), (one, other) => counted.set(other, one)); }
        const isTable = file.startsWith('creator/lab') || LISTS.includes(file);
        const scripts = file.endsWith('.svelte') ? [...code.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((x) => x[1]) : [code];
        for (const script of scripts) {
            const go = (node, inList) => {
                if (ts.isCallExpression(node)) {
                    const name = node.expression.getText();
                    const texts = (e) => ts.isStringLiteralLike(e) ? [e.text] : ts.isConditionalExpression(e) ? [...texts(e.whenTrue), ...texts(e.whenFalse)] : [];
                    if (name === 't') for (const text of texts(node.arguments[0])) found.add(text);
                    if (name === 'many' && ts.isStringLiteralLike(node.arguments[2] ?? node)) counted.set(node.arguments[2].text, node.arguments[1].text);
                }
                if (WHOLE.test(file) && ts.isStringLiteralLike(node) && isText(node.text)) found.add(node.text);
                if (ts.isStringLiteralLike(node) && isTable && isText(node.text)) {
                    const parent = node.parent, isNamed = ts.isPropertyAssignment(parent) && parent.initializer === node;
                    if (isNamed ? PROPS.includes(parent.name.getText()) || inList && file !== LOADERS : inList && (ts.isArrayLiteralExpression(parent) || ts.isVariableDeclaration(parent))) found.add(node.text);
                }
                // 'dots' in a list is shown as Dots.
                if (LISTS.includes(file) && ts.isStringLiteralLike(node) && ts.isArrayLiteralExpression(node.parent) && /^[a-z]{3,}( [a-z]+)*$/.test(node.text)) found.add(node.text[0].toUpperCase() + node.text.slice(1));
                ts.forEachChild(node, (child) => go(child, inList || (ts.isVariableDeclaration(node) && !!node.initializer && /^[A-Z_]+$/.test(node.name.getText()))));
            };
            go(ts.createSourceFile('x.ts', script, 99, true), false);
        }
    }
    for (const { name } of JSON.parse(fs.readFileSync(path.join(SRC, 'creator/lab/presets.json'), 'utf8'))) found.add(name);
    found.delete('');
    for (const text of counted.keys()) found.delete(text);
    return { found: [...found].sort(), counted };
}

const fileOf = (id) => path.join(WORDS, `${id}.json`), read = (id) => fs.existsSync(fileOf(id)) ? JSON.parse(fs.readFileSync(fileOf(id), 'utf8')) : {};
const write = (id, words) => fs.writeFileSync(fileOf(id), JSON.stringify(Object.fromEntries(Object.entries(words).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n');
/** How many and which {} a text has must stay. */
const holes = (text) => text.match(/\{\d?\}/g)?.length ?? 0;
const isWhole = (key, said, isCounted) => typeof said === 'string' && said.trim() && (isCounted || holes(key) === holes(said));
export function compare(id, { found, counted } = collect(id)) {
    const has = read(id), keys = [...found, ...counted.keys()];
    return { has, keys, missing: keys.filter((key) => !isWhole(key, has[key], counted.has(key))), old: Object.keys(has).filter((key) => !keys.includes(key)) };
}

// Words that come back everywhere: once chosen, they stay.
const CORE = ['Row', 'Card', 'choice', 'section', 'Points', 'Price', 'Requirements', 'Look', 'Frame', 'Parts', 'Backpack', 'Draft', 'Take', 'taken', 'Drops', 'Palette', 'Settings', 'Player', 'Costs', 'Gives', 'Only one', 'Mage', 'Several times', 'Only a text', 'pocket'];
// What a short text means where it stands.
const NOTES = {
    '{1} of {2}': 'what was undone: a part and whose, e.g. price of “Mage”', '{} of {}': 'a number of a number, 2 of 5', 'Lets go': 'title of a demo card: taking it drops another card', 'Takes another': 'title of a demo card: taking it takes another card too',
    Costs: 'title of a demo card that takes coins', Gives: 'title of a demo card that pays coins; also: this price gives points', Takes: 'this price takes points', 'One more': 'title of a demo card: one more card may be taken in a row',
    Sale: 'title of a demo card: things get cheaper', Taken: 'the color of a card the player has taken', taken: 'said of a card the player has', Bar: 'the bar with the points at the bottom of the page', Page: 'the background of the page',
    One: 'a palette of one color', Near: 'a palette of colors beside each other', Split: 'a palette: one color against two near its opposite', Look: 'colors, fonts and frames of the game', Row: 'a section of the page',
    Marks: 'marks put on cards', Marked: 'words with a marker', Parts: 'parts (addons) of a card', Closed: 'cannot be taken', 'Closed now': 'the card cannot be taken now', Loose: 'a card placed freely on the page',
};
const ask = (language, has) => `You translate the interface of CYOA Brew, a web editor for interactive "choose your own adventure" games, from English to ${NAMES[language] ?? language}.
Such a game is a page of sections (called rows in the code and in the English texts: "row" and "section" are the same thing) with cards (also called choices) in them. The player takes cards; they cost or give points; requirements say when a card or a row can be taken or is shown. The author edits on the page: a toolbar, a menu, side panels, short hints.
Input: one text a line, with its number: 12|Text. Output: only the same lines with the translation: 12|Translation. No comments. \\n in a text is a line break and stays.
Rules:
- Short, plain, natural words of a good modern editor, as a native author would expect them; buttons and titles as short as the English ones. Address the author informally but politely, as software in ${NAMES[language] ?? language} usually does; do not assume a gender. ${STYLE[language] ?? ''}
- One word for one thing everywhere: row/section, card/choice, points (what the player has and spends, never dots), price, requirement, look, frame, part (addon), backpack, draft.
- {} are values put in while it runs (names, numbers, words). Keep every one of them. If your language needs another order, number them by their English order: "{2} … {1}". Never add or lose one. Say it so that any name or number fits, without cases or endings on it.
- What stands in ⟨ ⟩ behind a text explains it and is not translated.
- [count] in front of a text marks a counted noun or phrase that stands after a number (or is chosen by one). Translate it without the mark. ${{ ru: 'Give the three forms after 1, 2, 5: карточка|карточки|карточек.', es: 'Give both forms, after 1 and 2: carta|cartas.' }[language] ?? 'One form.'}
- Texts in “” that name a card of the demo (“Costs”, “Gives”, “Only one”, “Opens a row” …) are the titles of cards in the same list: translate them the same way in both places.
- Keep as they are: CYOA, Brew, cyoa.cafe, ICC, HTML, CSS, JSON, GIF, .zip, key names (Ctrl+Z), code words of rules in examples (or, and, not, of, taken(…), shared), names of fonts, signs like + × → …, spaces in front or behind.${CORE.some((key) => has[key]) ? `\n- Already chosen: ${CORE.filter((key) => has[key]).map((key) => `${key} → ${has[key]}`).join('; ')}.` : ''}`;

/** The answers in the order of the texts. Line by line: a broken one costs no other. */
function claude(language, texts, has) {
    const run = spawnSync('claude', ['-p', '--model', 'sonnet', '--tools', '', '--strict-mcp-config', '--no-session-persistence', '--effort', 'low', '--output-format', 'json', '--system-prompt', ask(language, has)],
        { input: texts.map((text, i) => `${i + 1}|${text.replaceAll('\n', '\\n')}`).join('\n'), encoding: 'utf8', cwd: fs.mkdtempSync('/tmp/words-'), maxBuffer: 1 << 26 });
    const said = [];
    try {
        for (const line of JSON.parse(run.stdout).result.split('\n')) {
            const [, n, text] = /^(\d+)\|(.*)$/.exec(line) ?? [];
            if (n) said[n - 1] = text.replaceAll('\\n', '\n');
        }
    } catch { console.error('no answer:', (run.stderr || run.stdout).slice(0, 300)); }
    return said;
}

const SIZE = 250;
function fill(id) {
    const all = collect(id), { has, missing, old } = compare(id, all), MARK = '[count] ';
    for (const key of old) delete has[key];
    missing.sort((a, b) => CORE.includes(b) - CORE.includes(a)); // the words everything else is made of come first
    for (let at = 0; at < missing.length; at += SIZE) {
        const part = missing.slice(at, at + SIZE), said = claude(id, part.map((key) => (all.counted.has(key) ? MARK : '') + key + (NOTES[key] ? ` ⟨${NOTES[key]}⟩` : '')), has);
        for (const [i, key] of part.entries()) {
            const text = said[i];
            if (isWhole(key, text, all.counted.has(key))) has[key] = text.replace(MARK, '').replace(/ ?⟨[^⟩]*⟩$/, '');
        }
        write(id, has);
        console.log(id, Math.min(at + SIZE, missing.length), 'of', missing.length);
    }
    write(id, has);
    const left = compare(id, all).missing;
    if (left.length) console.log(id, 'still missing', left.length, left.slice(0, 5));
}

if (process.argv[1] === import.meta.filename) {
    const [what, ...ids] = process.argv.slice(2), all = collect('xx');
    fs.mkdirSync(WORDS, { recursive: true });
    if (what === 'list') console.log([...all.found, ...all.counted.keys()].join('\n'));
    else if (what === 'pseudo') write('xx', Object.fromEntries([...all.found, ...all.counted.keys()].map((key) => [key, `⟦${key}⟧`])));
    else if (what === 'fill') for (const id of ids) fill(id);
    else for (const file of fs.readdirSync(WORDS).filter((x) => x.endsWith('.json') && x !== 'xx.json')) {
        const { keys, missing, old } = compare(file.slice(0, -5));
        console.log(file, `${keys.length - missing.length}/${keys.length}`, missing.length ? `missing: ${missing.slice(0, 8).join(' · ')}` : '', old.length ? `no longer needed: ${old.length}` : '');
    }
}
