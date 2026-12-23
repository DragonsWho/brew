// The demo: a cheat sheet. Small cards without pictures, each says what it does and does it; the line under a heading says where
// that is set. Built with the functions the editor uses, so it is always a valid project. Rows can be copied from here into another
// game (shared-clip.ts).
import { app, wordMap } from '$core/store/state/app.svelte';
import type { Addon, Choice, Row, Score } from '$core/store/types';
import { addPoint, addPrice, editWords, insertAddons, setStart } from '$lib/store/editor/objects';
import { forgetSteps } from '$lib/store/editor/history.svelte';
import { paintOver } from '$lib/store/editor/paint.svelte';
import { nameIds } from '$lib/store/editor/readable-ids';
import { addChoice, createNewRow } from '$lib/store/editor/rows';
import { wordsFor } from '$lib/store/editor/requirements';
import { readRules } from '$lib/store/editor/rule-text';
import { DEMO } from '$lib/store/editor/drafts.svelte';
import { useFonts } from '$lib/store/editor/fonts';
import { LOOKS, styleOf } from './looks';

/** Finds the id of a card or a row by its title. */
type Find = (title: string) => string;
type Price = { coins?: number; karma?: number; key?: string; more?: Partial<Score> };
type Card = { title: string; text?: string; prices?: Price[]; rules?: string; more?: Partial<Choice>; effect?: (id: Find) => Partial<Choice>; parts?: string[]; paint?: Record<string, unknown> };
type Section = { title: string; text: string; note?: string; cards?: Card[]; rules?: string; more?: Partial<Row> };

const NAME = '[name]';
const SECTIONS: Section[] = [
    { title: 'Prices', text: 'The tag on the toolbar: drop it on a card. A double click on a price changes it.', note: 'Copy any row into your own game →', cards: [
        { title: 'Costs', text: 'Takes 5 coins.', prices: [{ coins: 5 }] },
        { title: 'Gives', text: 'A drawback pays you.', prices: [{ coins: -4 }] },
        { title: 'Two prices', text: 'Coins for karma.', prices: [{ coins: 3 }, { karma: -1 }] },
        { title: 'Several times', text: 'Up to 5, with + and –.', prices: [{ coins: 1 }],
            more: { isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesMinus: 0, numMultipleTimesPluss: 5, initMultipleTimesMinus: 0, multipleUseVariable: 0 } },
        { title: 'Friend price', text: 'A price has a key too: 6, or 2 with “Gives”.', prices: [{ coins: 6, key: 'not "Gives"' }, { coins: 2, key: '"Gives"' }] },
        { title: 'Dice', text: 'Gives 1 to 6 coins.', prices: [{ coins: -1, more: { isRandom: true, minValue: -6, maxValue: -1 } }] }] },
    { title: 'Only one', text: 'The pencil beside the title: the player takes 1. Another card takes the place of the first.', more: { allowedChoices: 1, objectWidth: 'col-md-4' }, cards: [
        { title: 'Warrior' }, { title: 'Mage' }, { title: 'Rogue' }] },
    { title: 'Requirements', text: 'The key on a card, then a click on the cards it needs.', cards: [
        { title: 'Needs one', text: 'The line above writes itself.', rules: '"Mage"' },
        { title: 'Any of', text: 'Warrior or Rogue.', rules: '"Warrior" or "Rogue"' },
        { title: 'Two of three', text: 'Two of “Costs”, “Gives”, “Two prices”.', rules: '2 of ("Costs", "Gives", "Two prices")' },
        { title: 'Not with', text: 'Never together.', rules: 'not "Gives"' },
        { title: 'Enough coins', text: 'At least 12.', rules: 'Coins >= 12' },
        { title: 'Opens a row', text: 'Take it and look below.' }] },
    { title: 'A row that waits', text: 'The key on the row: it is not there until “Opens a row” is taken.', rules: '"Opens a row"' },
    { title: 'Effects', text: 'The pencil on a card, then All settings, Functions: what happens when it is taken.', cards: [
        { title: 'Takes another', text: '“Costs” comes along.', effect: (id) => ({ activateOtherChoice: true, activateThisChoice: id('Costs') }) },
        { title: 'Lets go', text: '“Costs” is dropped.', effect: (id) => ({ deactivateOtherChoice: true, deactivateThisChoice: id('Costs') }) },
        { title: 'One more', text: '“Only one” allows two.', effect: (id) => ({ addToAllowChoice: true, idOfAllowChoice: [id('Only one')], numbAddToAllowChoice: 1 }) },
        { title: 'Sale', text: 'All prices above: 1 coin better.', effect: (id) => ({ discountOther: true, isDisChoices: true, discountRows: [id('Prices')], discountOperator: '1', discountValue: 1 }) },
        { title: 'Asks a word', text: `Hello, ${NAME}!`, more: { textfieldIsOn: true, customTextfieldIsOn: true, idOfTheTextfieldWord: NAME, wordPromptText: 'Your name?', wordChangeSelect: '', wordChangeDeselect: 'stranger' } },
        { title: 'Own colors', text: 'The brush, then “This card”.', paint: { objectBgColor: '#4A2C5E', objectBorderColor: '#C89BE8', objectTitleColor: '#F6E9FF' } }] },
    { title: 'Text and parts', text: '“Mark cards” on the toolbar makes text of a card; parts are added with the pencil, All settings, Addon.', more: { objectWidth: 'col-md-6' }, cards: [
        { title: 'Only text', text: 'Nobody can take this one. For rules, notes and stories between the cards.', more: { isNotSelectable: true } },
        { title: 'A card with parts', text: 'Each part can be taken, and have a price and a key.', parts: ['A free part', 'This one appears for a mage'] }] },
    { title: 'What was taken', text: 'The pencil beside the title: this row shows what the player took.', more: { isResultRow: true, resultGroupId: '' } },
];

export function buildDemo() {
    app.editorGameId = DEMO; // kept as a draft only when asked
    const look = LOOKS.find((x) => x.name === 'Graphite')!;
    Object.assign(app, { defaultRowTitle: '', defaultRowText: '', defaultChoiceTitle: '', defaultChoiceText: '' }); // what is added here starts empty
    Object.assign(app.styling, styleOf(look), {
        rowMargin: 4, rowBodyMarginTop: 2, rowBodyMarginBottom: 2, rowTextPaddingY: 0, objectMargin: 4, objectTextPadding: 6, addonMargin: 2,
        rowTitleTextSize: 125, rowTextTextSize: 90, objectTitleTextSize: 105, objectTextTextSize: 85, addonTitleTextSize: 90, addonTextTextSize: 80,
    });
    useFonts(look.fonts);
    for (const [name, start] of [['Coins', 10], ['Karma', 0]] as const) {
        const point = addPoint();
        editWords(point).rename(name);
        setStart(point, start);
    }
    const [coins, karma] = app.pointTypes.slice(-2);
    app.words.push({ id: NAME, replaceText: 'stranger' });
    wordMap.set(NAME, app.words[app.words.length - 1]);

    // What points at other cards is set when all of them are there and have their ids.
    const later: (() => void)[] = [];
    const items: (Row | Choice)[] = [];
    const id: Find = (title) => items.find((item) => item.title === title)!.id;
    for (const { title, text, note = '', cards = [], rules, more } of SECTIONS) {
        createNewRow(-1);
        const row = app.rows[app.rows.length - 1];
        Object.assign(row, { title, titleText: text, editorNote: note, objectWidth: 'col-lg-2', ...more });
        items.push(row);
        if (rules) later.push(() => row.requireds.push(...readRules(rules)));
        for (const { title, text = '', prices = [], rules, more, effect, parts = [], paint } of cards) {
            addChoice(row);
            const card = row.objects[row.objects.length - 1];
            Object.assign(card, { title, text, ...more });
            items.push(card);
            for (const { coins: value, karma: other, key, more } of prices) {
                addPrice(card, value ? coins.id : karma.id, (value ?? other)!);
                const price = card.scores[card.scores.length - 1];
                Object.assign(price, more);
                if (key) later.push(() => price.requireds.push(...readRules(key)));
            }
            insertAddons(row, card, parts.map((title) => ({ id: '', title, text: '', image: '', template: 1, requireds: [], scores: [], groups: [], isActive: false, isSelectable: true, parentId: '', multipleUseVariable: 0, selectedThisManyTimesProp: 0 }) as unknown as Addon));
            if (parts.length) later.push(() => card.addons[1].requireds.push(...readRules('"Mage"')));
            if (effect) later.push(() => Object.assign(card, effect(id)));
            if (paint) later.push(() => paintOver('one', { row, choice: card }, paint));
            if (rules) later.push(() => {
                card.requireds.push(...readRules(rules));
                for (const req of card.requireds) if (req.type === 'id') Object.assign(req, wordsFor(req), { showRequired: true });
            });
        }
    }
    nameIds();
    for (const set of later) set();
    forgetSteps(); // the demo as it comes is not a step to take back
}
