// What happens when a card is taken, as a short list of phrases. The fields are those of the forms (creator/Object/Fn*.svelte);
// the ten here are what games use, 94 % of 361 000 cards use none and most others a single one.
import { app, choiceMap, groupMap, pointTypeMap } from '$core/store/state/app.svelte';
import { plainText } from '$core/store/text/html';
import type { Choice, Score } from '$core/store/types';
import { addWord } from './lists';
import { addPoint, dropPrice, putPrice } from './objects';

interface Deed {
    /** In the list of what can be added. */
    name: string;
    has: (choice: Choice) => boolean;
    start: (choice: Choice) => void;
    /** Everything the forms clear with the switch. */
    fields: string[];
}
const WORD = ['textfieldIsOn', 'customTextfieldIsOn', 'idOfTheTextfieldWord', 'wordPromptText', 'wordChangeSelect', 'wordChangeDeselect'];
const wordId = () => app.words[0]?.id ?? addWord().id;
const DEEDS = {
    takes: {
        name: 'Take other cards', has: (c) => !!c.activateOtherChoice,
        start: (c) => { c.activateOtherChoice = true; c.activateThisChoice = ''; },
        fields: ['activateOtherChoice', 'isNotDeactivate', 'isAllowDeselect', 'isActivateRandom', 'numActivateRandom', 'activateThisChoice', 'activateAfterReset', 'isNotActiveUnselectable'],
    },
    drops: {
        name: 'Drop other cards', has: (c) => !!c.deactivateOtherChoice,
        start: (c) => { c.deactivateOtherChoice = true; c.deactivateThisChoice = ''; },
        fields: ['deactivateOtherChoice', 'deactivateThisChoice'],
    },
    more: {
        name: 'Allow more in a row', has: (c) => !!c.addToAllowChoice,
        start: (c) => Object.assign(c, { addToAllowChoice: true, idOfAllowChoice: [], numbAddToAllowChoice: 1 }),
        fields: ['addToAllowChoice', 'idOfAllowChoice', 'numbAddToAllowChoice'],
    },
    ask: {
        name: 'Ask for a word', has: (c) => !!c.textfieldIsOn && !!c.customTextfieldIsOn,
        start: (c) => { delete c.confirmIsOn; Object.assign(c, { textfieldIsOn: true, customTextfieldIsOn: true, idOfTheTextfieldWord: wordId(), wordPromptText: '', wordChangeSelect: '', wordChangeDeselect: '' }); },
        fields: WORD,
    },
    word: {
        name: 'Change a word', has: (c) => !!c.textfieldIsOn && !c.customTextfieldIsOn,
        start: (c) => { delete c.confirmIsOn; Object.assign(c, { textfieldIsOn: true, idOfTheTextfieldWord: wordId(), wordChangeSelect: '', wordChangeDeselect: '' }); },
        fields: WORD,
    },
    scroll: {
        name: 'Scroll to a row', has: (c) => !!c.scrollToRow,
        start: (c) => { c.scrollToRow = true; },
        fields: ['scrollToRow', 'scrollToObject', 'scrollObjectId', 'scrollRowId'],
    },
    back: {
        name: 'Change the background', has: (c) => !!c.changeBackground,
        start: (c) => Object.assign(c, { changeBackground: true, changedBgColorCode: '#223355' }),
        fields: ['changeBackground', 'changeBgImage', 'changedBgColorCode', 'bgImage'],
    },
    clear: {
        name: 'Clear all choices', has: (c) => !!c.cleanACtivatedOnSelect,
        start: (c) => { c.cleanACtivatedOnSelect = true; }, fields: ['cleanACtivatedOnSelect'],
    },
} satisfies Record<string, Deed>;
export type DeedKind = keyof typeof DEEDS;
const all = Object.entries(DEEDS) as [DeedKind, Deed][];

export const deedsOf = (choice: Choice) => all.filter(([, deed]) => deed.has(choice)).map(([kind]) => kind);
/** Asking for a word and changing one are one switch of the game: a card does one of them. */
export const canAdd = (choice: Choice) => all.filter(([kind, deed]) => !deed.has(choice) && !((kind === 'ask' || kind === 'word') && choice.textfieldIsOn)).map(([kind, { name }]) => ({ kind, name }));
export const addDeed = (choice: Choice, kind: DeedKind) => (DEEDS[kind] as Deed).start(choice);
export function dropDeed(choice: Choice, kind: DeedKind) {
    for (const key of DEEDS[kind].fields) delete choice[key];
}

/** What the card does besides: named here, set in all settings. */
const OTHERS: Record<string, string> = {
    discountOther: 'discounts other cards', duplicateRow: 'copies a row', isContentHidden: 'hides parts of a row', changeTemplates: 'changes layouts', changeWidth: 'changes widths',
    changePointBar: 'recolors the points bar', setBgmIsOn: 'plays music', muteBgm: 'stops the music', isFadeTransition: 'fades the screen', multiplyPointtypeIsOn: 'multiplies points',
    dividePointtypeIsOn: 'divides points', setPointtypeIsOn: 'sets points', isChangeVariables: 'sets a variable', confirmIsOn: 'asks to confirm', isSelectDelayed: 'waits before it is taken', sfxOnSelect: 'plays a sound',
};
export const othersOf = (choice: Choice) => Object.keys(OTHERS).filter((key) => choice[key]).map((key) => OTHERS[key]);

// ---- the cards of "takes" and "drops": "id,id/ON#uses,group" ----
export type CardList = 'activateThisChoice' | 'deactivateThisChoice';
export interface Named { id: string; uses?: number; name: string; /** It takes a number of uses. */ isMany: boolean }
const split = (list: string | undefined) => (list ?? '').split(',').map((one) => one.trim()).filter(Boolean);
export const cardsOf = (choice: Choice, key: CardList): Named[] => split(choice[key]).map((one) => {
    const [id, uses] = one.split('/ON#'), it = choiceMap.get(id)?.choice;
    return { id, uses: uses === undefined ? undefined : parseInt(uses), name: it ? plainText(it.title) || it.debugTitle || id : groupMap.get(id)?.name || id, isMany: !!it?.isSelectableMultiple };
});
const write = (choice: Choice, key: CardList, list: Named[]) => { choice[key] = list.map(({ id, uses }) => (uses === undefined ? id : `${id}/ON#${uses}`)).join(','); };
/** Puts a card or a group on the list or takes it off. A card with uses is taken once. */
export function toggleCard(choice: Choice, key: CardList, id: string) {
    if (id === choice.id) return;
    const list = cardsOf(choice, key), left = list.filter((one) => one.id !== id);
    if (left.length === list.length) {
        const isMany = !!choiceMap.get(id)?.choice.isSelectableMultiple;
        left.push({ id, name: '', isMany, uses: isMany ? 1 : undefined });
    }
    write(choice, key, left);
}
export const setUses = (choice: Choice, key: CardList, id: string, uses: number) => write(choice, key, cardsOf(choice, key).map((one) => (one.id === id ? { ...one, uses } : one)));

// ---- memory: "has met the witch", "how often he lied". Points the player never sees, which a third of the games make by hand. ----
export const memories = () => app.pointTypes.filter((point) => point.editorMemory);
export const isMemory = (score: Score) => !!pointTypeMap.get(score.id)?.editorMemory;
export const remembered = (choice: Choice) => (choice.scores ?? []).filter(isMemory);
/** The card adds one to it each time it is taken; `name` may be a new one. */
export function remember(choice: Choice, name: string) {
    const known = memories().find((point) => point.name.toLowerCase() === name.toLowerCase());
    if (known && remembered(choice).some(({ id }) => id === known.id)) return;
    const point = known ?? Object.assign(addPoint(), { name, beforeText: `${name}: `, editorMemory: true, isNotShownPointBar: true, isNotShownObjects: true, editorHidden: true, editorHiddenOnCards: true });
    putPrice(choice, point.id, -1);
}
export const forgetMemory = dropPrice;
