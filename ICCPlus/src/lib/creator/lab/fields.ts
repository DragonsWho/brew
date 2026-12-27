// Every setting of a card, a part, a price, a row, a point type and the game: one table for the one form that shows them (Fields.svelte).
// `on` and `clear` leave the project exactly as the forms of ICC do (Toggle.svelte): what is off is not in the file.
import { t } from '$lib/store/editor/words.svelte';
import { unpriced } from '$lib/store/editor/unpriced';
import { app, objectWidths } from '$core/store/state/app.svelte';
import { PER_ROW_LIMITS } from '$core/store/constants';
import { toggleMusicBar } from '$core/store/media/bgm.svelte';
import type { Choice } from '$core/store/types';
import { followAutoActive, followStart } from '$lib/store/editor/auto-active';
import { choiceName, rowName } from '$lib/store/editor/labels';
import { addonWidths, choiceTemplates, rowJustifies, rowTemplates } from '../options';

/** What is edited: whatever object of the project; the fields know its keys. */
export type Item = Record<string, any>;
export type Option = { value: any; text: string };
export type Field = {
    key: string; name: string; group: string;
    /** `check` if nothing is said. `many`: a list of ids, `one`: an id, `picture`: a data URL. */
    kind?: 'number' | 'range' | 'text' | 'long' | 'code' | 'select' | 'many' | 'one' | 'color' | 'picture' | 'note';
    /** The text of a `note`. */
    say?: (it: Item) => string;
    help?: string;
    unit?: string; min?: number; max?: number; step?: number;
    options?: () => Option[];
    /** Shown only then; a field that belongs to another one stands under it. */
    when?: (it: Item) => boolean;
    under?: string;
    on?: () => Item; clear?: true | string[];
    /** Anything else that has to happen. */
    after?: (it: Item, value: any) => void;
    /** Other fields that change with it. */
    also?: (value: any) => Item;
    /** Not while the card is taken: the engine would not find what it has to take back. */
    lock?: boolean;
    /** What is shown while the project says nothing. */
    empty?: any;
};

const byName = (list: { id: string; name?: string }[]): Option[] => list.map(({ id, name }) => ({ value: id, text: name || id }));
const points = () => byName(app.pointTypes), groups = () => byName(app.groups), sounds = () => byName(app.soundEffects);
const words = () => app.words.map(({ id }) => ({ value: id, text: id })), switches = () => app.variables.map(({ id }) => ({ value: id, text: id }));
const allRows = () => [...app.rows, ...app.backpack];
const rows = (): Option[] => allRows().map((row) => ({ value: row.id, text: rowName(row) }));
const cards = (): Option[] => allRows().flatMap((row) => row.objects.map((choice) => ({ value: choice.id, text: choiceName(choice) })));
const takeable = (): Option[] => allRows().flatMap((row) => row.objects.flatMap((choice) => [{ value: choice.id, text: choiceName(choice) },
    ...(choice.addons ?? []).filter((addon) => addon.isSelectable).map((addon) => ({ value: addon.id, text: `${choiceName(choice)}: ${addon.title || addon.id}` }))]));
const list = (...texts: string[]): Option[] => texts.map((text, i) => ({ value: String(i + 1), text }));
const plain = (values: string[]): Option[] => values.map((value) => ({ value, text: value }));
const JUSTIFY = plain(rowJustifies.map(({ value }) => value));
const widths = () => objectWidths.map(({ value, text }) => ({ value, text: value ? text : 'As the row says' }));
const inGroup = (group: string, fields: Omit<Field, 'group'>[]): Field[] => fields.map((field) => ({ ...field, group }));
const isAddon = (it: Item) => 'parentId' in it, isCard = (it: Item) => !isAddon(it);
const IDS = 'Ids of rows, cards or groups with a comma between them. An id is under “Name and id”.';
const DELAY = 'What the player clicks meanwhile may come out wrong: only if you know why.';

/** Off means off for every price of the card, too. */
function noTimes(it: Item) {
    for (const score of it.scores ?? []) { delete score.multiplyByTimes; delete score.displayMulScore; }
}

/** What a card does and how it is taken; the same for a part that can be taken. */
export const CARD: Field[] = [
    ...inGroup('Taking it', [
        { key: 'isSelectableMultiple', name: 'Can be taken several times', lock: true,
            clear: ['isMultipleUseVariable', 'multipleScoreId', 'hideMultipleCounter', 'numMultipleTimesMinus', 'numMultipleTimesPluss', 'initMultipleTimesMinus', 'allowSelectByClick', 'useSlider', 'hideCounter', 'showMulInAddon'],
            on: () => ({ numMultipleTimesMinus: 0, numMultipleTimesPluss: app.defaultChoiceMaxNum, initMultipleTimesMinus: 0, isMultipleUseVariable: true }),
            after: (it, on) => { if (on) delete it.isAutoActive; else noTimes(it); if (isAddon(it)) it.multipleUseVariable = 0; } },
        { key: 'numMultipleTimesPluss', name: 'At most', kind: 'number', under: 'isSelectableMultiple', lock: true, empty: 0 },
        { key: 'numMultipleTimesMinus', name: 'At least', kind: 'number', under: 'isSelectableMultiple', lock: true, empty: 0, help: 'Below 0 some rules stop working.', after: (it, n) => it.initMultipleTimesMinus = n },
        { key: 'allowSelectByClick', name: 'A click on the card takes the first one', under: 'isSelectableMultiple', clear: true },
        { key: 'hideCounterUntilSelect', name: 'No counter before that', under: 'allowSelectByClick', clear: true },
        { key: 'useSlider', name: 'A slider instead of + and −', under: 'isSelectableMultiple', clear: ['hideCounter'] },
        { key: 'hideCounter', name: 'No number beside the slider', under: 'useSlider', clear: true },
        { key: 'hideMultipleCounter', name: 'No counter while the card is closed', under: 'isSelectableMultiple', clear: true },
        { key: 'isMultipleUseVariable', name: 'Count in the card itself', under: 'isSelectableMultiple', lock: true, clear: true, help: 'Off: a point type counts. Most settings need this on.',
            after: (it, on) => { if (on) delete it.multipleScoreId; else noTimes(it); } },
        { key: 'multipleScoreId', name: 'The points that count it', kind: 'one', options: points, under: 'isSelectableMultiple', when: (it) => !it.isMultipleUseVariable, lock: true, help: 'Points that nothing else uses.' },
        { key: 'isNotSelectable', name: 'The player cannot take it', clear: true, when: (it) => !it.isAutoActive },
        { key: 'selectOnce', name: 'The player cannot give it back', clear: true, when: (it) => !it.isAutoActive },
        { key: 'isAutoActive', name: 'Taken by itself as soon as it can be', when: (it) => isCard(it) && !it.isSelectableMultiple, after: (it) => followAutoActive(it as Choice) },
        { key: 'isTakenAtStart', name: 'Taken at the start of the game', clear: true, when: (it) => !it.isAutoActive, after: (it) => followStart(it as Choice), help: 'Also after “Start over” and after a card that clears everything. The player may give it back, unless you say otherwise above.' },
        { key: 'notDeselectedByReq', name: 'Stays taken when it is not allowed any more', clear: true, when: isCard },
        { key: 'notDeselectedByClean', name: 'Stays taken when everything is cleared', clear: ['activateAfterReset'], when: (it) => !it.isAutoActive },
        { key: 'isCountDisabled', name: 'Does not count in the limit of the row', clear: true, when: isCard },
        { key: 'countAsChoice', name: 'Counts in the limit of the row', clear: true, when: isAddon },
        { key: 'deselectParent', name: 'Given back, it takes the card along', clear: true, when: isAddon },
        { key: 'deselectWhenNoAddon', name: 'Given back when none of its parts is taken', clear: true, when: (it) => (it.addons ?? []).some((addon: Item) => addon.isSelectable) },
        { key: 'isImageUpload', name: 'The player may put in a picture', clear: true, lock: true },
        { key: 'isSelectDelayed', name: 'Taken after a while', when: (it) => isCard(it) && !it.isAutoActive, on: () => ({ selectDelayTime: 1000 }), clear: ['selectDelayTime'], help: DELAY },
        { key: 'selectDelayTime', name: 'After', kind: 'number', unit: 'ms', under: 'isSelectDelayed', empty: 0 },
        { key: 'isDeselectDelayed', name: 'Given back after a while', when: (it) => isCard(it) && !it.isAutoActive, on: () => ({ deselectDelayTime: 1000 }), clear: ['deselectDelayTime'], help: DELAY },
        { key: 'deselectDelayTime', name: 'After', kind: 'number', unit: 'ms', under: 'isDeselectDelayed', empty: 0 },
    ]),
    ...inGroup('What it does to other cards', [
        { key: 'cleanACtivatedOnSelect', name: 'Clears everything taken before', clear: true, lock: true },
        { key: 'activateOtherChoice', name: 'Takes other cards', lock: true, clear: ['isNotDeactivate', 'isAllowDeselect', 'isActivateRandom', 'numActivateRandom', 'activateThisChoice', 'activateAfterReset'] },
        { key: 'activateThisChoice', name: 'These', kind: 'text', under: 'activateOtherChoice', lock: true, help: 'Ids of cards or groups with a comma between them; card/ON#2 takes it twice. Easier: “When it is taken” in the window of the card, with clicks on the page.' },
        { key: 'isNotDeactivate', name: 'They stay when this one is given back', under: 'activateOtherChoice', clear: true, lock: true },
        { key: 'isAllowDeselect', name: 'The player may give them back', under: 'activateOtherChoice', clear: ['activateAfterReset'], lock: true },
        { key: 'activateAfterReset', name: 'Take them again after a reset', under: 'isAllowDeselect', when: (it) => it.notDeselectedByClean, clear: true, lock: true },
        { key: 'isNotActiveUnselectable', name: 'Only those the player could take now', under: 'activateOtherChoice', clear: true, lock: true },
        { key: 'isActivateRandom', name: 'Only some of them, at random', under: 'activateOtherChoice', on: () => ({ numActivateRandom: 0 }), clear: true, lock: true },
        { key: 'numActivateRandom', name: 'How many', kind: 'number', under: 'isActivateRandom', lock: true, empty: 0 },
        { key: 'deactivateOtherChoice', name: 'Gives other cards back', clear: ['deactivateThisChoice'], lock: true },
        { key: 'deactivateThisChoice', name: 'These', kind: 'text', under: 'deactivateOtherChoice', lock: true, help: 'Ids of cards or groups with a comma between them.' },
        { key: 'addToAllowChoice', name: 'Allows more or fewer cards in a row', on: () => ({ idOfAllowChoice: [] }), clear: ['idOfAllowChoice', 'numbAddToAllowChoice'], lock: true },
        { key: 'numbAddToAllowChoice', name: 'How many more', kind: 'number', under: 'addToAllowChoice', lock: true, empty: 0 },
        { key: 'idOfAllowChoice', name: 'In the rows', kind: 'many', options: rows, under: 'addToAllowChoice', lock: true },
        { key: 'isContentHidden', name: 'Hides what is on the cards of a row', on: () => ({ hiddenContentsRow: [], hiddenContentsType: [] }), clear: ['hiddenContentsRow', 'hiddenContentsType'], lock: true },
        { key: 'hiddenContentsRow', name: 'In the rows', kind: 'many', options: rows, under: 'isContentHidden', lock: true },
        { key: 'hiddenContentsType', name: 'What', kind: 'many', under: 'isContentHidden', lock: true,
            options: () => list('Titles', 'Pictures', 'Texts', 'Prices', 'Requirements', 'Titles of parts', 'Pictures of parts', 'Texts of parts', 'Parts not taken', 'Parts not allowed') },
        { key: 'showAllAddons', name: 'Shows the parts of all cards', clear: true, lock: true },
        { key: 'changeTemplates', name: 'Moves the pictures of other cards', on: () => ({ changeToThisTemplate: 1 }), clear: ['changeTemplatesList', 'changeToThisTemplate'], lock: true },
        { key: 'changeToThisTemplate', name: 'To', kind: 'select', options: () => choiceTemplates, under: 'changeTemplates', lock: true, empty: 1 },
        { key: 'changeTemplatesList', name: 'Of', kind: 'text', under: 'changeTemplates', lock: true, help: IDS },
        { key: 'changeAddonTemplate', name: 'Of their parts, too', under: 'changeTemplates', clear: true, lock: true },
        { key: 'changeWidth', name: 'Changes the width of other cards', on: () => ({ changeToThisWidth: '' }), clear: ['changeWidthList', 'changeToThisWidth'], lock: true },
        { key: 'changeToThisWidth', name: 'To', kind: 'select', options: widths, under: 'changeWidth', lock: true, empty: '' },
        { key: 'changeWidthList', name: 'Of', kind: 'text', under: 'changeWidth', lock: true, help: IDS },
        { key: 'duplicateRow', name: 'Adds a copy of a row', clear: ['dRowAddSufReq', 'dRowAddSufFunc', 'duplicateRowId', 'duplicateRowPlace'], lock: true },
        { key: 'duplicateRowId', name: 'Which row', kind: 'one', options: rows, under: 'duplicateRow', lock: true },
        { key: 'duplicateRowPlace', name: 'After the row', kind: 'one', options: rows, under: 'duplicateRow', lock: true },
        { key: 'dRowAddSufReq', name: 'Its requirements look at the first row', under: 'duplicateRow', clear: true, lock: true, help: 'Off: at the copy. Ids in it end in /D#1, /D#2…' },
        { key: 'dRowAddSufFunc', name: 'Its effects work on the first row', under: 'duplicateRow', clear: true, lock: true },
    ]),
    ...inGroup('Sales', [
        { key: 'discountOther', name: 'Changes the prices of other cards', lock: true,
            on: () => ({ discountGroups: [], discountPointTypes: [], discountValue: 0 }), after: (it, on) => { if (on && isCard(it)) it.discountShow = it.discountTextDuplicated = true; },
            clear: ['discountLowLimitIsOn', 'discountLowLimit', 'discountShow', 'discountBeforeText', 'discountAfterText', 'isDisChoices', 'discountGroups', 'discountChoices', 'discountRows', 'discountPointTypes', 'discountOperator', 'discountValue', 'discountTextDuplicated', 'replaceScoreText', 'hideScoreValue', 'hideScoreIcon', 'useDiscountCount', 'discountCount', 'countPerSelection', 'showOrigScore'] },
        { key: 'discountOperator', name: 'How', kind: 'select', options: () => list('Cheaper by', 'Dearer by', 'Multiply by', 'Divide by', 'Set to'), under: 'discountOther', lock: true },
        { key: 'discountValue', name: 'By how much', kind: 'number', under: 'discountOther', lock: true, empty: 0 },
        { key: 'discountPointTypes', name: 'Which points', kind: 'many', options: points, under: 'discountOther', lock: true },
        { key: 'discountGroups', name: 'Cards of the groups', kind: 'many', options: groups, under: 'discountOther', when: (it) => !it.isDisChoices, lock: true },
        { key: 'isDisChoices', name: 'Name rows and cards instead of groups', under: 'discountOther', on: () => ({ discountChoices: [], discountRows: [] }), clear: ['discountChoices', 'discountRows'], after: (it, on) => { if (on) delete it.discountGroups; else it.discountGroups = []; }, lock: true },
        { key: 'discountRows', name: 'All cards of the rows', kind: 'many', options: rows, under: 'isDisChoices', lock: true },
        { key: 'discountChoices', name: 'And the cards', kind: 'many', options: takeable, under: 'isDisChoices', lock: true, help: 'Not those that stand in the rows above.' },
        { key: 'discountOther', name: '', kind: 'note', under: 'discountOther', when: (it) => unpriced(it as never).length > 0,
            say: (it) => t('No price to change on {}. A sale only changes prices that are there: give them a price of 0 in its points.', unpriced(it as never).join(', ')) },
        { key: 'stackableDiscount', name: 'Adds to other sales', under: 'discountOther', clear: true, lock: true },
        { key: 'discountLowLimitIsOn', name: 'Not below a price', under: 'discountOther', on: () => ({ discountLowLimit: 0 }), clear: ['discountLowLimit'], lock: true },
        { key: 'discountLowLimit', name: 'The lowest price', kind: 'number', under: 'discountLowLimitIsOn', lock: true, empty: 0 },
        { key: 'useDiscountCount', name: 'Only for so many cards', under: 'discountOther', on: () => ({ discountCount: 0 }), clear: ['discountCount', 'countPerSelection'], lock: true },
        { key: 'discountCount', name: 'How many', kind: 'number', min: 0, under: 'useDiscountCount', lock: true, empty: 0 },
        { key: 'countPerSelection', name: 'A card taken twice counts twice', under: 'useDiscountCount', clear: true, lock: true },
        { key: 'discountShow', name: 'Show the new price', under: 'discountOther', on: () => ({ discountTextDuplicated: true }), clear: ['discountBeforeText', 'discountAfterText', 'discountTextDuplicated', 'replaceScoreText', 'hideScoreValue', 'hideScoreIcon', 'showOrigScore'], lock: true },
        { key: 'showOrigScore', name: 'And the old one', under: 'discountShow', clear: true, lock: true },
        { key: 'discountBeforeText', name: 'Text before it', kind: 'text', under: 'discountShow', lock: true },
        { key: 'discountAfterText', name: 'Text after it', kind: 'text', under: 'discountShow', lock: true },
        { key: 'discountTextDuplicated', name: 'The same text only once', under: 'discountShow', clear: true, lock: true },
        { key: 'replaceScoreText', name: 'These texts instead of those of the price', under: 'discountShow', on: () => ({ discountTextDuplicated: true }), clear: ['hideScoreValue', 'hideScoreIcon'], lock: true },
        { key: 'hideScoreValue', name: 'Without the number', under: 'replaceScoreText', clear: true, lock: true },
        { key: 'hideScoreIcon', name: 'Without the icon', under: 'replaceScoreText', clear: true, lock: true },
    ]),
    ...inGroup('Points, words, switches', [
        { key: 'multiplyPointtypeIsOn', name: 'Multiplies points', on: () => ({ pointTypeToMultiply: [], multiplyWithThis: 0 }), clear: ['multiplyPointtypeIsId', 'pointTypeToMultiply', 'multiplyWithThis'], lock: true },
        { key: 'pointTypeToMultiply', name: 'Which', kind: 'many', options: points, under: 'multiplyPointtypeIsOn', lock: true },
        { key: 'multiplyWithThis', name: 'By', kind: 'number', under: 'multiplyPointtypeIsOn', when: (it) => !it.multiplyPointtypeIsId, lock: true, empty: 0 },
        { key: 'multiplyPointtypeIsId', name: 'By other points, not by a number', under: 'multiplyPointtypeIsOn', clear: true, after: (it, on) => { if (on) delete it.multiplyWithThis; else it.multiplyWithThis = 0; }, lock: true },
        { key: 'multiplyWithThis', name: 'By', kind: 'one', options: points, under: 'multiplyPointtypeIsId', lock: true },
        { key: 'dividePointtypeIsOn', name: 'Divides points', on: () => ({ pointTypeToDivide: [], divideWithThis: 0 }), clear: ['pointTypeToDivide', 'divideWithThis'], lock: true },
        { key: 'pointTypeToDivide', name: 'Which', kind: 'many', options: points, under: 'dividePointtypeIsOn', lock: true },
        { key: 'divideWithThis', name: 'By', kind: 'number', under: 'dividePointtypeIsOn', lock: true, empty: 0 },
        { key: 'setPointtypeIsOn', name: 'Sets points to a value', on: () => ({ pointTypeToSet: [], setWithThis: '' }), clear: ['pointTypeToSet', 'setWithThis'], lock: true },
        { key: 'pointTypeToSet', name: 'Which', kind: 'many', options: points, under: 'setPointtypeIsOn', lock: true },
        { key: 'setWithThis', name: 'To', kind: 'text', under: 'setPointtypeIsOn', lock: true, help: 'A number, or a sum with ids of points: {gold} * 2' },
        { key: 'isChangeVariables', name: 'Turns switches', on: () => ({ changedVariables: [], changeType: '1' }), clear: ['changedVariables', 'changeType'], lock: true },
        { key: 'changedVariables', name: 'Which', kind: 'many', options: switches, under: 'isChangeVariables', lock: true },
        { key: 'changeType', name: 'How', kind: 'select', options: () => list('On', 'Off', 'The other way'), under: 'isChangeVariables', lock: true },
        { key: 'textfieldIsOn', name: 'Changes a word', on: () => ({ wordChangeSelect: '', wordChangeDeselect: '' }), clear: ['customTextfieldIsOn', 'idOfTheTextfieldWord', 'wordPromptText', 'wordChangeSelect', 'wordChangeDeselect'], after: (it, on) => { if (on) delete it.confirmIsOn; }, lock: true },
        { key: 'idOfTheTextfieldWord', name: 'Which', kind: 'one', options: words, under: 'textfieldIsOn', lock: true },
        { key: 'customTextfieldIsOn', name: 'The player writes it', under: 'textfieldIsOn', on: () => ({ wordPromptText: '' }), clear: ['wordPromptText'], lock: true },
        { key: 'wordPromptText', name: 'Question', kind: 'text', under: 'customTextfieldIsOn', lock: true },
        { key: 'wordChangeSelect', name: 'When taken', kind: 'text', under: 'textfieldIsOn', when: (it) => !it.customTextfieldIsOn, lock: true },
        { key: 'wordChangeDeselect', name: 'When given back', kind: 'text', under: 'textfieldIsOn', lock: true },
        { key: 'confirmIsOn', name: 'Asks first: are you sure?', on: () => ({ wordPromptText: '' }), clear: ['wordPromptText'], lock: true,
            after: (it, on) => { if (on) for (const key of ['textfieldIsOn', 'customTextfieldIsOn', 'idOfTheTextfieldWord', 'wordChangeSelect', 'wordChangeDeselect']) delete it[key]; } },
        { key: 'wordPromptText', name: 'Question', kind: 'text', under: 'confirmIsOn', lock: true },
    ]),
    ...inGroup('Scroll, background, sound', [
        { key: 'scrollToRow', name: 'Scrolls to a place', clear: ['scrollToObject', 'scrollObjectId', 'scrollRowId'], lock: true },
        { key: 'scrollRowId', name: 'Row', kind: 'one', options: rows, under: 'scrollToRow', when: (it) => !it.scrollToObject, lock: true },
        { key: 'scrollToObject', name: 'To a card, not to a row', under: 'scrollToRow', clear: ['scrollObjectId'], after: (it, on) => { if (on) delete it.scrollRowId; }, lock: true },
        { key: 'scrollObjectId', name: 'Card', kind: 'one', options: cards, under: 'scrollToObject', lock: true },
        { key: 'changeBackground', name: 'Changes the background', on: () => ({ changedBgColorCode: '#000000' }), clear: ['changedBgColorCode', 'changeBgImage', 'bgImage'], lock: true },
        { key: 'changedBgColorCode', name: 'Color', kind: 'color', under: 'changeBackground', when: (it) => !it.changeBgImage, lock: true, empty: '#000000' },
        { key: 'changeBgImage', name: 'A picture instead', under: 'changeBackground', clear: ['bgImage'], after: (it, on) => { if (on) delete it.changedBgColorCode; }, lock: true },
        { key: 'bgImage', name: 'Picture', kind: 'picture', under: 'changeBgImage', lock: true },
        { key: 'changePointBar', name: 'Changes the point bar', clear: ['changeBarBgColorIsOn', 'changeBarTextColorIsOn', 'changeBarIconColorIsOn', 'changedBarBgColor', 'changedBarTextColor', 'changedBarIconColor'], lock: true },
        { key: 'changeBarBgColorIsOn', name: 'Its background', under: 'changePointBar', on: () => ({ changedBarBgColor: '#000000' }), clear: ['changedBarBgColor'], lock: true },
        { key: 'changedBarBgColor', name: 'Color', kind: 'color', under: 'changeBarBgColorIsOn', lock: true, empty: '#000000' },
        { key: 'changeBarTextColorIsOn', name: 'Its text', under: 'changePointBar', on: () => ({ changedBarTextColor: '#000000' }), clear: ['changedBarTextColor'], lock: true },
        { key: 'changedBarTextColor', name: 'Color', kind: 'color', under: 'changeBarTextColorIsOn', lock: true, empty: '#000000' },
        { key: 'changeBarIconColorIsOn', name: 'Its icons', under: 'changePointBar', on: () => ({ changedBarIconColor: '#000000' }), clear: ['changedBarIconColor'], lock: true },
        { key: 'changedBarIconColor', name: 'Color', kind: 'color', under: 'changeBarIconColorIsOn', lock: true, empty: '#000000' },
        { key: 'isFadeTransition', name: 'Fades the page out and in', when: isCard, on: () => ({ fadeTransitionColor: '#000000FF', fadeInTransitionTime: 250, fadeOutTransitionTime: 250 }), clear: ['fadeTransitionColor', 'fadeInTransitionTime', 'fadeOutTransitionTime'], lock: true },
        { key: 'fadeTransitionColor', name: 'Color', kind: 'color', under: 'isFadeTransition', lock: true, empty: '#000000FF' },
        { key: 'fadeInTransitionTime', name: 'In', kind: 'number', unit: 'ms', under: 'isFadeTransition', lock: true, empty: 0 },
        { key: 'fadeOutTransitionTime', name: 'Out', kind: 'number', unit: 'ms', under: 'isFadeTransition', lock: true, empty: 0 },
        { key: 'setBgmIsOn', name: 'Starts music', clear: ['bgmNoLoop', 'bgmFadeIn', 'bgmFadeInSec', 'bgmFadeOut', 'bgmFadeOutSec', 'bgmId', 'useAudioURL'], lock: true },
        { key: 'bgmId', name: 'YouTube id or address', kind: 'text', under: 'setBgmIsOn', lock: true, help: 'Of a YouTube video only the id: naktUDBaHuw. With the next one on: the address of an audio file.' },
        { key: 'useAudioURL', name: 'It is the address of a file', under: 'setBgmIsOn', clear: true, lock: true },
        { key: 'bgmNoLoop', name: 'Play it once', under: 'setBgmIsOn', clear: true, lock: true },
        { key: 'bgmFadeIn', name: 'Begin softly', under: 'setBgmIsOn', on: () => ({ bgmFadeInSec: 0 }), clear: ['bgmFadeInSec'], lock: true },
        { key: 'bgmFadeInSec', name: 'In', kind: 'number', unit: 'ms', under: 'bgmFadeIn', lock: true, empty: 0 },
        { key: 'bgmFadeOut', name: 'End softly', under: 'setBgmIsOn', on: () => ({ bgmFadeOutSec: 0 }), clear: ['bgmFadeOutSec'], lock: true },
        { key: 'bgmFadeOutSec', name: 'In', kind: 'number', unit: 'ms', under: 'bgmFadeOut', lock: true, empty: 0 },
        { key: 'muteBgm', name: 'Stops the music', clear: true, lock: true },
        { key: 'useSfx', name: 'Has sounds of its own', when: isCard, clear: ['sfxId', 'sfxOnSelect', 'sfxIdOnSelect', 'sfxOnDeselect', 'sfxIdOnDeselect'], lock: true },
        { key: 'sfxOnSelect', name: 'When taken', under: 'useSfx', clear: ['sfxIdOnSelect'], lock: true },
        { key: 'sfxIdOnSelect', name: 'Sound', kind: 'one', options: sounds, under: 'sfxOnSelect', lock: true },
        { key: 'sfxOnDeselect', name: 'When given back', under: 'useSfx', clear: ['sfxIdOnDeselect'], lock: true },
        { key: 'sfxIdOnDeselect', name: 'Sound', kind: 'one', options: sounds, under: 'sfxOnDeselect', lock: true },
    ]),
    ...inGroup('Where it shows', [
        { key: 'isNotResult', name: 'Not in the rows that show what was taken', clear: true },
        { key: 'isNotBuild', name: 'Not in the list of the build', clear: true },
        { key: 'isNotSearchable', name: 'Not found by the search', clear: true },
        { key: 'hideScoreUpdate', name: 'No message when its price changes', clear: true },
        { key: 'backpackBtnRequirement', name: 'The backpack shows only once this is taken', clear: true, lock: true, after: (_, on) => { app.hideBackpackBtn += on ? 1 : -1; } },
        { key: 'showScoreInAddon', name: 'Its prices stand in its first part', clear: true, when: isCard },
        { key: 'showReqInAddon', name: 'Its requirements stand in its first part', clear: true, when: isCard },
        { key: 'showMulInAddon', name: 'Its counter stands in its first part', clear: true, when: (it) => isCard(it) && it.isSelectableMultiple },
        { key: 'showDebugTitle', name: 'Your own name for it in the list of the build', clear: true, when: isCard },
    ]),
];

/** How a card stands in its row. */
export const CARD_PLACE: Field[] = inGroup('Place', [
    { key: 'objectWidth', name: 'Width', kind: 'select', options: widths },
    { key: 'template', name: 'Picture', kind: 'select', options: () => choiceTemplates },
    { key: 'randomWeight', name: 'Chance to be drawn', kind: 'number', empty: 100, when: (it) => app.rows.some((row) => row.isWeightedRandom && row.objects.some(({ id }) => id === it.id)) },
    { key: 'addonImgObjectFillHeight', name: 'Height of the pictures of its parts', kind: 'number', unit: 'px', min: 0, empty: 0, when: () => !!(app.styling.useAddonDesign && app.styling.addonImgObjectFillIsOn) },
]);

/** The parts (addons) of a card. */
export const PARTS: Field[] = inGroup('Parts', [
    { key: 'addonJustify', name: 'Parts stand', kind: 'select', options: () => plain(['start', 'center', 'end', 'space-around', 'space-between', 'fill']) },
    { key: 'useSeperateAddon', name: 'Under the card, not beside its picture', clear: true },
]);
export const PART: Field[] = inGroup('Part', [
    { key: 'title', name: 'Title', kind: 'text' },
    { key: 'text', name: 'Text', kind: 'long' },
    { key: 'image', name: 'Picture', kind: 'picture' },
    { key: 'template', name: 'Picture stands', kind: 'select', options: () => choiceTemplates },
    { key: 'addonWidth', name: 'Width', kind: 'select', options: () => addonWidths },
    { key: 'showAddon', name: 'Always there', clear: true, help: 'Off: only when what it needs is there.' },
    { key: 'hideAddon', name: 'Only when the card is taken', clear: true },
    { key: 'skipIndex', name: 'Without the price and requirement of the card', clear: true },
]);

/** One price. */
const isSum = (it: Item) => it.useExpression, isRandom = (it: Item) => it.isRandom;
function moreThanNumber(it: Item) {
    if (it.isRandom || it.useExpression) it.setValue ??= false;
    else delete it.setValue;
    if (it.isRandom && it.useExpression) { it.expMinValue ??= ''; it.expMaxValue ??= ''; }
    else { delete it.expMinValue; delete it.expMaxValue; }
}
export const PRICE: Field[] = inGroup('Price', [
    { key: 'id', name: 'Points', kind: 'one', options: points, lock: true },
    { key: 'value', name: 'Costs', kind: 'number', when: (it) => !isSum(it) && !isRandom(it), lock: true, help: 'Below 0 the card gives them.' },
    { key: 'beforeText', name: 'Text before', kind: 'text' },
    { key: 'afterText', name: 'Text after', kind: 'text' },
    { key: 'showScore', name: 'The player sees it' },
    { key: 'hideValue', name: 'Without the number', under: 'showScore', clear: true },
    { key: 'isRandom', name: 'At random', on: () => ({ minValue: 0, maxValue: 0 }), clear: ['minValue', 'maxValue'], after: moreThanNumber, lock: true },
    { key: 'minValue', name: 'From', kind: 'number', under: 'isRandom', when: (it) => !isSum(it), lock: true, empty: 0 },
    { key: 'maxValue', name: 'To', kind: 'number', under: 'isRandom', when: (it) => !isSum(it), lock: true, empty: 0 },
    { key: 'useExpression', name: 'Reckoned from other points', on: () => ({ expValue: '' }), clear: ['expValue'], after: moreThanNumber, lock: true, help: 'With their ids: {gold} * 2' },
    { key: 'expValue', name: 'Sum', kind: 'text', under: 'useExpression', when: (it) => !isRandom(it), lock: true },
    { key: 'expMinValue', name: 'From', kind: 'text', under: 'useExpression', when: isRandom, lock: true },
    { key: 'expMaxValue', name: 'To', kind: 'text', under: 'useExpression', when: isRandom, lock: true },
    { key: 'isNotRecalculateSelf', name: 'Stays as it was when the card was taken', clear: true, lock: true, help: 'Its own effects do not change it later.' },
    { key: 'isNotRecalculatable', name: 'Other cards do not change it later', clear: true, lock: true },
    { key: 'isNotDiscountable', name: 'No sales', clear: true, lock: true },
    { key: 'removeSpace', name: 'No space between text and number', clear: true, lock: true },
]);
/** Only on a card that is taken several times. */
export const PRICE_TIMES: Field[] = inGroup('Price', [
    { key: 'multiplyByTimes', name: 'Times how often it is taken', clear: ['displayMulScore'], lock: true },
    { key: 'displayMulScore', name: 'Show the whole sum', under: 'multiplyByTimes', clear: true, lock: true },
]);

const shows = (it: Item) => it.isResultRow || it.isGroupRow, isRandomRow = (it: Item) => it.buttonRandom;
export const ROW: Field[] = [
    ...inGroup('Kind of row', [
        { key: 'isInfoRow', name: 'Cards are only to read' },
        { key: 'isResultRow', name: 'Shows what the player took', on: () => ({ isGroupRow: false }) },
        { key: 'isGroupRow', name: 'Shows a group of cards', on: () => ({ isResultRow: false }) },
        { key: 'resultGroupId', name: 'Of the group', kind: 'one', options: groups, when: shows, help: 'None: everything that was taken.' },
        { key: 'resultShowRowTitle', name: 'With the title of the row a card comes from', when: shows },
        { key: 'choicesShareTemplate', name: 'All pictures on top', when: shows },
        { key: 'textIsRemoved', name: 'Leave something out', when: shows, clear: ['objectTitleRemoved', 'objectImageRemoved', 'objectTextRemoved', 'objectScoreRemoved', 'objectRequirementRemoved', 'addonTitleRemoved', 'addonImageRemoved', 'addonTextRemoved', 'unselAddonRemoved', 'unmetAddonRemoved'] },
        ...([['objectTitleRemoved', 'Titles'], ['objectImageRemoved', 'Pictures'], ['objectTextRemoved', 'Texts'], ['objectScoreRemoved', 'Prices'], ['objectRequirementRemoved', 'Requirements'], ['addonTitleRemoved', 'Titles of parts'],
            ['addonImageRemoved', 'Pictures of parts'], ['addonTextRemoved', 'Texts of parts'], ['unselAddonRemoved', 'Parts not taken'], ['unmetAddonRemoved', 'Parts not allowed']].map(([key, name]) => ({ key, name, under: 'textIsRemoved' }))),
    ]),
    ...inGroup('Button', [
        { key: 'isButtonRow', name: 'A button in place of the picture', on: () => ({ image: '', buttonType: true, buttonId: '', buttonText: 'Click', buttonRandom: false, buttonRandomNumber: 1 }),
            after: (it, on) => { if (!on) for (const key of ['buttonType', 'buttonId', 'buttonText', 'buttonTypeRadio', 'pointTypeRandom', 'btnPointAddon', 'randomMin', 'randomMax', 'buttonRandom', 'buttonRandomNumber', 'isWeightedRandom', 'onlyUnselectedChoices', 'onlyIfNoChoices']) delete it[key]; } },
        { key: 'buttonText', name: 'Says', kind: 'text', under: 'isButtonRow' },
        { key: 'buttonTypeRadio', name: 'It', kind: 'select', under: 'isButtonRow', empty: 'choiceselect', options: () => [{ value: 'choiceselect', text: 'takes cards or turns a switch' }, { value: 'sumaddon', text: 'gives points at random' }] },
        { key: 'btnPointAddon', name: 'Gives points', under: 'isButtonRow', when: (it) => it.buttonTypeRadio === 'sumaddon', on: () => ({ randomMin: 0, randomMax: 0 }), clear: ['pointTypeRandom', 'randomMin', 'randomMax'] },
        { key: 'pointTypeRandom', name: 'Which', kind: 'one', options: points, under: 'btnPointAddon' },
        { key: 'randomMin', name: 'From', kind: 'number', under: 'btnPointAddon', empty: 0 },
        { key: 'randomMax', name: 'To', kind: 'number', under: 'btnPointAddon', empty: 0 },
        { key: 'buttonRandom', name: 'Takes cards of this row at random', under: 'isButtonRow', when: (it) => it.buttonTypeRadio !== 'sumaddon', on: () => ({ buttonRandomNumber: 1, isWeightedRandom: false }),
            clear: ['buttonRandomNumber', 'isWeightedRandom', 'onlyUnselectedChoices', 'onlyIfNoChoices', 'allowActivateUnselectable'], after: (it, on) => { if (on) delete it.buttonId; } },
        { key: 'buttonRandomNumber', name: 'How many', kind: 'number', under: 'buttonRandom', when: (it) => !it.isWeightedRandom },
        { key: 'isWeightedRandom', name: 'Each card has its own chance', under: 'buttonRandom', clear: true, help: 'It is then set in “Place” of the card.', after: (it, on) => { if (on) delete it.buttonRandomNumber; else it.buttonRandomNumber = 1; } },
        { key: 'onlyUnselectedChoices', name: 'Only those not taken yet', under: 'buttonRandom', clear: true },
        { key: 'allowActivateUnselectable', name: 'Also those the player cannot take', under: 'buttonRandom', clear: true },
        { key: 'onlyIfNoChoices', name: 'Works only while nothing is taken here', under: 'buttonRandom', clear: true },
        { key: 'buttonId', name: 'Turns the switch', kind: 'one', options: switches, under: 'isButtonRow', when: (it) => it.buttonTypeRadio !== 'sumaddon' && !isRandomRow(it) },
        { key: 'buttonType', name: 'A second click turns it back', under: 'isButtonRow', when: (it) => it.buttonTypeRadio !== 'sumaddon' && !isRandomRow(it), clear: true },
    ]),
    ...inGroup('Taking cards', [
        { key: 'allowedChoices', name: 'At most', kind: 'number', min: 0, help: '0: any number.' },
        { key: 'deselectChoices', name: 'Gives its cards back when the row closes' },
    ]),
    ...inGroup('Layout', [
        { key: 'objectWidth', name: 'Width of a card', kind: 'select', options: () => objectWidths.filter(({ value }) => value) },
        { key: 'overrideWidth', name: 'No widths of their own', clear: true, help: 'Cards that have one take that of the row.' },
        { key: 'preserveWidth', name: 'As many side by side on a phone', clear: true },
        { key: 'rowJustify', name: 'A line that is not full', kind: 'select', options: () => JUSTIFY },
        { key: 'template', name: 'Picture', kind: 'select', options: () => rowTemplates },
        { key: 'width', name: 'Half as wide as the page' },
        { key: 'objectImgObjectFillHeight', name: 'Height of the pictures on cards', kind: 'number', unit: 'px', min: 0, empty: 0, when: () => !!app.styling.objectImgObjectFillIsOn },
        { key: 'resultGroupId', name: 'Where its cards are shown, they belong to', kind: 'one', options: groups, when: (it) => !shows(it), help: 'For rows that show a group of what was taken.' },
    ]),
];

const sides = (key: string, under: string, when?: Field['when']): Omit<Field, 'group'>[] => [
    { key: key.replace('OnSide', 'SidePlacement'), name: 'At the text after the number', under, when }, { key, name: 'On the right side of the text', under, when },
];
export const POINT: Field[] = [
    ...inGroup('Points', [
        { key: 'name', name: 'Name', kind: 'text' },
        { key: 'startingSum', name: 'Starts with', kind: 'number', after: (it, n) => { if (!it.allowFloat) it.startingSum = Math.floor(n); it.initValue = it.startingSum; } },
        { key: 'belowZeroNotAllowed', name: 'Not below 0' },
        { key: 'allowFloat', name: 'With decimals', on: () => ({ decimalPlaces: 2 }), clear: ['decimalPlaces'] },
        { key: 'decimalPlaces', name: 'How many are shown', kind: 'number', min: 0, under: 'allowFloat' },
        { key: 'isNotShownPointBar', name: 'Not on the bar' },
        { key: 'isNotShownObjects', name: 'Not on the cards' },
        { key: 'activatedId', name: 'Until this is taken', kind: 'text', when: (it) => it.isNotShownPointBar || it.isNotShownObjects, help: 'The id of a card, a switch or a shared requirement.' },
    ]),
    ...inGroup('Texts', [
        { key: 'beforeText', name: 'On the bar before the number', kind: 'text' },
        { key: 'afterText', name: 'After it', kind: 'text' },
        { key: 'plussOrMinusAdded', name: '+ or − before prices' },
        { key: 'plussOrMinusInverted', name: 'The other way round', under: 'plussOrMinusAdded' },
        { key: 'useScoreText', name: 'New prices have a text', on: () => ({ scoreBeforeText: '', scoreAfterText: '' }), clear: ['scoreBeforeText', 'scoreAfterText'] },
        { key: 'scoreBeforeText', name: 'Before', kind: 'text', under: 'useScoreText' },
        { key: 'scoreAfterText', name: 'After', kind: 'text', under: 'useScoreText' },
    ]),
    ...inGroup('Colors', [
        { key: 'pointColorsIsOn', name: 'Own colors on cards', on: () => ({ positiveColor: '#000000FF', negativeColor: '#000000FF' }), clear: ['positiveColor', 'negativeColor'] },
        { key: 'positiveColor', name: 'Costs', kind: 'color', under: 'pointColorsIsOn', empty: '#000000FF' },
        { key: 'negativeColor', name: 'Gives', kind: 'color', under: 'pointColorsIsOn', empty: '#000000FF' },
        { key: 'pointPrivateColorIsOn', name: 'Own colors on the bar', on: () => ({ privateColor: '#000000FF', privateNegativeColor: '#000000FF' }), clear: ['privateColor', 'privateNegativeColor'] },
        { key: 'privateColor', name: 'Above 0', kind: 'color', under: 'pointPrivateColorIsOn', empty: '#000000FF' },
        { key: 'privateNegativeColor', name: 'Below 0', kind: 'color', under: 'pointPrivateColorIsOn', empty: '#000000FF' },
        { key: 'treatZeroAsNegative', name: '0 looks like below 0', clear: true },
    ]),
    ...inGroup('Icon', [
        { key: 'iconIsOn', name: 'Has an icon', clear: ['image', 'iconWidth', 'iconHeight', 'imageOnSide', 'imageSidePlacement'] },
        { key: 'image', name: 'Picture', kind: 'picture', under: 'iconIsOn' },
        { key: 'iconWidth', name: 'Width', kind: 'number', unit: 'px', min: 0, under: 'iconIsOn', empty: 0 },
        { key: 'iconHeight', name: 'Height', kind: 'number', unit: 'px', min: 0, under: 'iconIsOn', empty: 0 },
        ...sides('imageOnSide', 'iconIsOn'),
        { key: 'useSeperatePosition', name: 'Stands elsewhere on cards', under: 'iconIsOn', clear: ['imageOnSideInChoice', 'imageSidePlacementInChoice', 'negativeImageOnSideInChoice', 'negativeImageSidePlacementInChoice'] },
        ...sides('imageOnSideInChoice', 'useSeperatePosition'),
        { key: 'negativeIconIsOn', name: 'Another one below 0', under: 'iconIsOn', clear: ['negativeImage', 'negativeIconWidth', 'negativeIconHeight', 'negativeImageOnSide', 'negativeImageSidePlacement'] },
        { key: 'negativeImage', name: 'Picture', kind: 'picture', under: 'negativeIconIsOn' },
        { key: 'negativeIconWidth', name: 'Width', kind: 'number', unit: 'px', min: 0, under: 'negativeIconIsOn', empty: 0 },
        { key: 'negativeIconHeight', name: 'Height', kind: 'number', unit: 'px', min: 0, under: 'negativeIconIsOn', empty: 0 },
        ...sides('negativeImageOnSide', 'negativeIconIsOn'),
        ...sides('negativeImageOnSideInChoice', 'negativeIconIsOn', (it) => it.useSeperatePosition),
    ]),
];

/** The game (SettingsPanel.svelte): first what many games need. */
export const GAME: Field[] = [
    ...inGroup('For the player', [
        { key: 'enableSearch', name: 'A search for cards' },
        { key: 'importedChoicesIsOpen', name: 'A button to keep the build and bring it back' },
        { key: 'showMusicPlayer', name: 'A music player on top', after: (_, on) => toggleMusicBar(on) },
        { key: 'isPointerCursor', name: 'A hand over cards, not an arrow' },
        { key: 'hideScoresUpdated', name: 'No message when prices change' },
    ]),
    ...inGroup('On small screens', [
        { key: 'objectsPerRow', name: 'Cards side by side, at most', kind: 'select', options: () => PER_ROW_LIMITS },
        { key: 'smallerScreenPx', name: 'Small is up to', kind: 'number', unit: 'px', min: 0, empty: 720 },
        { key: 'minimizeTemplate', name: 'Pictures on top of the text' },
        { key: 'enableHalfRow', name: 'Keep half rows side by side' },
        { key: 'useVW', name: 'Letters grow with the screen' },
    ]),
];
const template = (key: string, options: Option[]): Omit<Field, 'group'> => ({ key, name: 'Picture', kind: 'select', options: () => options });
export const GAME_MORE: Field[] = [
    ...inGroup('A new row starts with', [
        { key: 'defaultRowTitle', name: 'Title', kind: 'text' }, { key: 'defaultRowText', name: 'Text', kind: 'long' },
        { key: 'defaultRowWidth', name: 'Width of a card', kind: 'select', options: () => objectWidths.filter(({ value }) => value) },
        { key: 'defaultRowJustify', name: 'A line that is not full', kind: 'select', options: () => JUSTIFY },
        { key: 'defaultRowAllowedChoices', name: 'At most', kind: 'number', min: 0 }, template('defaultRowTemplate', rowTemplates),
    ]),
    ...inGroup('A new card starts with', [
        { key: 'defaultChoiceTitle', name: 'Title', kind: 'text' }, { key: 'defaultChoiceText', name: 'Text', kind: 'long' },
        { key: 'defaultChoiceWidth', name: 'Width', kind: 'select', options: widths }, { key: 'defaultChoiceMaxNum', name: 'Several times: at most', kind: 'number', min: 0 }, template('defaultChoiceTemplate', choiceTemplates),
    ]),
    ...inGroup('A new part starts with', [
        { key: 'defaultAddonTitle', name: 'Title', kind: 'text' }, { key: 'defaultAddonText', name: 'Text', kind: 'long' },
        { key: 'defaultAddonWidth', name: 'Width', kind: 'select', options: () => addonWidths }, template('defaultAddonTemplate', choiceTemplates),
        { key: 'defaultAddonJustify', name: 'Parts stand', kind: 'select', options: () => plain(['start', 'center', 'end', 'space-around', 'space-between', 'fill']) },
        { key: 'defaultUseSeperateAddon', name: 'Under the card, not beside its picture' }, { key: 'defaultUseShowAddon', name: 'Always there' }, { key: 'defaultUseHideAddon', name: 'Only when the card is taken' },
    ]),
    ...inGroup('A new price or requirement says', [
        { key: 'defaultUseShowScore', name: 'The player sees prices' }, { key: 'defaultBeforePoint', name: 'Before a price', kind: 'text' }, { key: 'defaultAfterPoint', name: 'After it', kind: 'text' },
        { key: 'defaultUseShowReq', name: 'The player sees requirements' }, { key: 'defaultBeforeReq', name: 'Before a requirement', kind: 'text' }, { key: 'defaultAfterReq', name: 'After it', kind: 'text' },
        { key: 'defaultOrReq', name: 'Some of several', kind: 'text' }, { key: 'orderOrReqText', name: 'The number stands', kind: 'select', options: () => [{ value: '0', text: 'before: 1 of A, B' }, { value: '1', text: 'after: A, B of 1' }] },
        { key: 'defaultSelReq', name: 'So many of a row or group', kind: 'text' }, { key: 'orderSelReqText', name: 'The number stands', kind: 'select', options: () => [{ value: '0', text: 'before: 2 from Magic' }, { value: '1', text: 'after: Magic from 2' }] },
    ]),
    ...inGroup('Loading', [
        { key: 'preloadImages', name: 'Load the pictures of the backpack at the start' },
        { key: 'preloadExternalImages', name: 'Load pictures from other sites at the start' },
        { key: 'tooltipDelay', name: 'Notes on pictures show after', kind: 'number', unit: 'ms', min: 0, empty: 1000 },
    ]),
    ...inGroup('Only for you', [
        { key: 'checkDeleteRow', name: 'Ask before a row is deleted' }, { key: 'checkDeleteObject', name: 'Ask before a card is deleted' }, { key: 'checkSelectAll', name: 'Ask before all cards are taken or cleared' },
        { key: 'addPrefix', name: 'New ids say what they are: row-…, choice-…' },
        { key: 'rowIdLength', name: 'Letters in the id of a row', kind: 'number', min: 4, empty: 4 }, { key: 'objectIdLength', name: 'Letters in the id of a card', kind: 'number', min: 4, empty: 4 },
    ]),
];
