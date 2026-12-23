// One small game with everything in it that real games use: a row for each mechanic, with points of its own, what is clicked there and what
// must come of it. zoo.mjs plays it. A new bug or a new engine function gets a row here.
//
// step: 'a' a click on card a, 'a+' / 'a-' its counter, 'a.x' its addon x, '#' the button of the row,
// 'ok', 'ok:word' or '[Button]' the open dialog. After "→": what is taken in the row
// (a*2: two uses, ?: whatever), after "|" the points, in quotes a text that is there, with ! one that is not. `fixed`: the number in docs/known-issues.md of an upstream bug, there the original plays otherwise.

const req = (type, more) => ({ required: true, type, reqId: '', reqId1: '', reqPoints: 0, operator: '1', cmpType: 0, more: [], requireds: [], orRequired: [], orRequireds: [], showRequired: true, beforeText: 'Required:', afterText: '', ...more });
const cases = [];
/** Ids are written short inside a case; `$` before a name in any text makes it the full id of this case. */
function add(key, title, { start = 10, point = {}, row = {}, more = [], cards, steps, fixed, groups = {}, words = {}, variables = {}, globals = {} }) {
  cases.push({ key, title, start, point, row, more, cards, steps, fixed, groups, words, variables, globals });
}
const needs = (id, more) => ({ requireds: [req('id', { reqId: `$${id}`, ...more })] });
const multi = (max, more) => ({ isSelectableMultiple: true, isMultipleUseVariable: true, numMultipleTimesPluss: max, numMultipleTimesMinus: 0, initMultipleTimesMinus: 0, multipleUseVariable: 0, ...more });
const takes = (list, more) => ({ activateOtherChoice: true, activateThisChoice: list, ...more });
const cheaper = (value, more) => ({ discountOther: true, discountOperator: '1', discountValue: value, isDisChoices: true, discountChoices: ['$b'], ...more });

const PICTURE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
/** A design of its own, every part of it switched on. */
const own = (seed) => ({ isPrivateStyling: true, ...Object.fromEntries(['Filter', 'Text', 'Object', 'ObjectImage', 'Background', 'Addon', 'AddonImage', 'MultiChoice', 'Row', 'RowImage'].map((x) => [`private${x}IsOn`, true])), styling: {
  selFilterBlurIsOn: true, selFilterBlur: 1, unselFilterBrightIsOn: true, unselFilterBright: 80, reqFilterOpacIsOn: true, reqFilterOpac: 40, selBorderColorIsOn: true, selFilterBgColorIsOn: true, selFilterBgColor: '#225522', selBorderColor: '#ffcc00',
  objectTitle: 'Georgia', objectTitleTextSize: 130, objectTitleAlign: 'left', objectTitleColor: '#aa0000', objectText: 'Georgia', objectTextTextSize: 90, objectTextAlign: 'right', objectTextColor: '#00aa00', scoreTextColor: '#0000aa', scoreTextSize: 80, rowTitleColor: '#330033', rowTitleTextSize: 200, rowTextColor: '#003333',
  objectBorderIsOn: true, objectBorderStyle: 'dashed', objectBorderColor: '#111111', objectBorderWidth: 3, objectBorderRadiusTopLeft: 9, objectBorderRadiusTopRight: 0, objectBorderRadiusBottomRight: 9, objectBorderRadiusBottomLeft: 0, objectMargin: 6, objectTextPadding: 7,
  objectBgColorIsOn: true, objectBgColor: seed === 'row' ? '#eeeedd' : '#ddeeee', objectImageWidth: 60, objectImageMarginTop: 4, objectImageMarginBottom: 5, rowBgColorIsOn: true, rowBgColor: '#f0f0f0', rowMargin: 4, addonBgColorIsOn: true, addonBgColor: '#ffeeee', addonBorderIsOn: true, addonBorderStyle: 'solid', addonBorderColor: '#222222', addonBorderWidth: 1,
} });

// ---- points ----
add('price', 'Costs and gives', { cards: { a: 3, b: -2 }, steps: ['a → a | 7', 'b → a b | 9', 'a → b | 12', 'b → | 10'] });
add('debt', 'No debt', { start: 2, point: { belowZeroNotAllowed: true }, cards: { a: 3, b: -2 }, steps: ['a → | 2', 'b → b | 4', 'a → a b | 1', 'b → a b | 1', 'a → b | 4'] });
add('token', 'One token, no limit of the row (Dragon Echo)', { start: 1, point: { belowZeroNotAllowed: true }, cards: { a: 1, b: 1 }, steps: ['a → a | 0', 'b → a | 0', 'a → | 1', 'b → b | 0'] });
add('dice', 'A rolled price', { cards: { a: { scores: [{ value: 0, isRandom: true, minValue: 3, maxValue: 3 }] } }, steps: ['a → a | 7', 'a → | 10'] });
add('formula', 'A price by formula', { cards: { a: { scores: [{ value: 0, useExpression: true, expValue: '{$p} / 2' }] } }, steps: ['a → a | 8', 'a → | 10'] }); // counted again once it is paid
add('formula1', 'The same, counted once', { cards: { a: { scores: [{ value: 0, useExpression: true, expValue: '{$p} / 2', isNotRecalculateSelf: true }] } }, steps: ['a → a | 5', 'a → | 10'] });
add('pricereq', 'A price only with another card', { cards: { a: 0, b: { scores: [{ value: 4, requireds: [req('id', { reqId: '$a' })] }] } }, steps: ['b → b | 10', 'a → a b | 6', 'a → b | 10'] });
add('pricestay', 'The same, not counted again', { cards: { a: 0, b: { scores: [{ value: 4, isNotRecalculatable: true, requireds: [req('id', { reqId: '$a' })] }] } }, steps: ['b → b | 10', 'a → a b | 10', 'b → a | 10', 'b → a b | 6'] });
add('float', 'Halves', { point: { allowFloat: true, decimalPlaces: 1 }, cards: { a: 2.5 }, steps: ['a → a | 7.5'] });
add('mult', 'Points times two', { cards: { a: 0, b: { multiplyPointtypeIsOn: true, pointTypeToMultiply: ['$p'], multiplyWithThis: 2 } }, steps: ['b → b | 20', 'b → | 10'] });
add('div', 'Points by two', { cards: { b: { dividePointtypeIsOn: true, pointTypeToDivide: ['$p'], divideWithThis: 2 } }, steps: ['b → b | 5', 'b → | 10'] });
add('set', 'Points set', { cards: { b: { setPointtypeIsOn: true, pointTypeToSet: ['$p'], setWithThis: '3' } }, steps: ['b → b | 3', 'b → | 10'] });

// ---- how many ----
add('one', 'One of a row: another takes its place', { row: { allowedChoices: 1 }, cards: { a: 1, b: 2 }, steps: ['a → a | 9', 'b → b | 8', 'b → | 10'] });
add('two', 'Two of a row', { row: { allowedChoices: 2 }, cards: { a: 0, b: 0, c: 0 }, steps: ['a → a', 'b → a b', 'c → b c'] });
add('once', 'Cannot be taken back', { row: { allowedChoices: 1 }, cards: { a: { selectOnce: true }, b: 0 }, steps: ['a → a', 'b → a', 'a → a'] });
add('free', 'Not counted in the row', { row: { allowedChoices: 1 }, cards: { a: { isCountDisabled: true }, b: 0 }, steps: ['a → a', 'b → a b'] });
add('more', 'One more', { row: { allowedChoices: 1 }, cards: { a: { addToAllowChoice: true, idOfAllowChoice: ['$'], numbAddToAllowChoice: 1 }, b: 0, c: 0 }, steps: ['a → a', 'b → a b', 'c → b c', 'c → b'] });
add('count', 'Several times', { cards: { a: multi(2, { price: 3 }) }, steps: ['a+ → a*1 | 7', 'a+ → a*2 | 4', 'a+ → a*2 | 4', 'a- → a*1 | 7', 'a- → | 10'] });
add('times', 'Each use dearer', { cards: { a: multi(3, { scores: [{ value: 2, multiplyByTimes: true }] }) }, steps: ['a+ → a*1 | 8', 'a+ → a*2 | 4', 'a- → a*1 | 8'] });
add('info', 'Only to read', { row: { isInfoRow: true }, cards: { a: 1 }, steps: ['a → | 10'] });

// ---- requirements ----
add('need', 'Needs a card', { cards: { a: 0, b: needs('a') }, steps: ['b →', 'a → a', 'b → a b', 'a →'] });
add('not', 'Not with a card', { cards: { a: 0, b: needs('a', { required: false }) }, steps: ['b → b', 'a → a', 'b → a'] });
add('any', 'Two of three', { cards: { a: 0, b: 0, c: 0, d: { requireds: [req('or', { orNum: 2, orRequireds: ['a', 'b', 'c'].map((x) => req('id', { reqId: `$${x}` })) })] } }, steps: ['a → a', 'd → a', 'c → a c', 'd → a c d'] });
add('oldor', 'Any of, written by old engines', { cards: { a: 0, b: 0, d: { requireds: [req('or', { orRequired: [{ req: '$a' }, { req: '$b' }], orRequireds: undefined })] } }, steps: ['d →', 'b → b', 'd → b d'] });
for (const [n, open] of [['1', '11'], ['2', '10 11'], ['3', '10'], ['4', '9 10'], ['5', '9']]) {
  // Points stand at 9, 10 and 11 while d is tried; it is open where `open` says.
  const is = (x) => open.split(' ').includes(x) ? 'd' : '';
  add(`op${n}`, `Points, sign ${n}`, { cards: { a: 1, b: -1, d: { requireds: [req('points', { reqId: '$p', operator: n, reqPoints: 10 })] } }, steps: [`d → ${is('10')} | 10`, ...(is('10') ? ['d → | 10'] : []), 'a → a | 9', `d → a ${is('9')} | 9`, ...(is('9') ? ['d → a | 9'] : []), 'a → | 10', 'b → b | 11', `d → b ${is('11')} | 11`] });
}
add('rowsum', 'Two of a row needed', { cards: { a: 0, b: 0, d: { requireds: [req('selFromRows', { selRows: ['$'], reqPoints: 2, operator: '2', selFromOperators: '1', selNum: 2 })] } }, steps: ['a → a', 'd → a', 'b → a b', 'd → a b d'] });
add('groupsum', 'One of a group needed', { groups: { g: ['a', 'b'] }, cards: { a: { groups: ['$g'] }, b: { groups: ['$g'] }, d: { requireds: [req('selFromGroups', { selGroups: ['$g'], reqPoints: 1, operator: '2', selFromOperators: '1', selNum: 1 })] } }, steps: ['d →', 'b → b', 'd → b d'] });
add('global', 'A named requirement', { globals: { q: [req('id', { reqId: '$a' })] }, cards: { a: 0, d: { requireds: [req('gid', { reqId: '$q' })] } }, steps: ['d →', 'a → a', 'd → a d'] });
add('nested', 'A requirement that counts only with another', { cards: { a: 0, b: 0, d: { requireds: [req('id', { reqId: '$a', requireds: [req('id', { reqId: '$b' })] })] } }, steps: ['d → d', 'd →', 'b → b', 'd → b', 'a → a b', 'd → a b d'] });
add('uses', 'Two uses needed', { cards: { a: multi(3), d: needs('a/ON#2') }, steps: ['a+ → a*1', 'd → a*1', 'a+ → a*2', 'd → a*2 d'] });
add('custom', 'A formula with ==', { fixed: 8, cards: { a: 0, d: { requireds: [req('custom', { reqId: '{choice:$a} == 1' })] } }, steps: ['d →', 'a → a', 'd → a d'] });
add('waits', 'A row that lets go', { row: { deselectChoices: true, requireds: [req('id', { reqId: '$x' })] }, more: [{ x: 0 }], cards: { a: 2 }, steps: ['x → x | 10', 'a → x a | 8', 'x → | 10'] });

// ---- one card moves another ----
add('take', 'Takes another along', { cards: { a: takes('$b'), b: 2 }, steps: ['a → a b | 8', 'b → a b | 8', 'a → | 10'] });
add('lend', 'The same, may be let go', { cards: { a: takes('$b', { isAllowDeselect: true }), b: 2 }, steps: ['a → a b | 8', 'b → a | 10', 'a → | 10'] });
add('keep', 'Stays when the other goes', { cards: { a: takes('$b', { isNotDeactivate: true }), b: 2 }, steps: ['a → a b | 8', 'a → b | 8'] });
add('take2', 'Two uses of another', { cards: { a: takes('$b/ON#2'), b: multi(5, { price: 1 }) }, steps: ['a → a b*2 | 8', 'a → | 10'] });
add('drop', 'Lets another go', { cards: { a: { deactivateOtherChoice: true, deactivateThisChoice: '$b' }, b: 2 }, steps: ['b → b | 8', 'a → a | 10'] });
add('draw', 'One of two at random', { cards: { a: takes('$b,$c', { isActivateRandom: true, numActivateRandom: 1 }), b: 3, c: 3 }, steps: ['a → ? | 7', 'a → | 10'] });
add('less', 'Another cheaper', { cards: { a: cheaper(2), b: 5 }, steps: ['a → a | 10', 'b → a b | 7', 'a → b | 5'] });
add('lessfirst', 'Cheaper after it was paid', { cards: { a: cheaper(2), b: 5 }, steps: ['b → b | 5', 'a → a b | 7', 'b → a | 10'] });
add('floor', 'Cheaper, but not below', { cards: { a: cheaper(9, { discountLowLimitIsOn: true, discountLowLimit: 1 }), b: 5 }, steps: ['a → a | 10', 'b → a b | 9'] });
add('grouped', 'A group cheaper', { groups: { g: ['b', 'c'] }, cards: { a: { discountOther: true, discountOperator: '1', discountValue: 1, discountGroups: ['$g'] }, b: { price: 2, groups: ['$g'] }, c: { price: 3, groups: ['$g'] } }, steps: ['a → a', 'b → a b | 9', 'c → a b c | 7'] });
add('first', 'The first one cheaper', { groups: { g: ['b', 'c'] }, cards: { a: { discountOther: true, discountOperator: '1', discountValue: 2, discountGroups: ['$g'], useDiscountCount: true, discountCount: 1, countPerSelection: true }, b: { price: 2, groups: ['$g'] }, c: { price: 3, groups: ['$g'] } }, steps: ['a → a', 'b → a b | 10', 'c → a b c | 7'] });
add('var', 'A switch', { variables: { v: false }, cards: { a: { isChangeVariables: true, changedVariables: ['$v'], changeType: '1' }, d: { requireds: [req('id', { reqId: '$v' })] } }, steps: ['d →', 'a → a', 'd → a d'] });
add('delay', 'Taken a little later', { cards: { a: { isSelectDelayed: true, selectDelayTime: 120, price: 1 } }, steps: ['a → a | 9'] });

add('unless', 'Any of these shuts it', { cards: { a: 0, b: 0, d: { requireds: [req('or', { required: false, orNum: 2, orRequireds: ['a', 'b'].map((x) => req('id', { reqId: `$${x}` })) })] } }, steps: ['d → d', 'b → b', 'd → b', 'b →', 'd → d'] });
add('compare', 'One sum against another', { cards: { a: 3, d: { requireds: [req('pointCompare', { reqId: '$p', reqId1: '$p', operator: '3', cmpType: 1, more: [] })] } }, steps: ['d → d', 'a → a d | 7'] });
add('nohand', 'Only another card can take it', { cards: { a: takes('$b'), b: { isNotSelectable: true, price: 1 } }, steps: ['b → | 10', 'a → a b | 9'] });
add('counter', 'A counter that moves points', { cards: { a: { isSelectableMultiple: true, isMultipleUseVariable: false, multipleScoreId: '$p', numMultipleTimesPluss: 12, numMultipleTimesMinus: 8 } }, steps: ['a+ → ? | 11', 'a- → ? | 10', 'a- → ? | 9', 'a- → ? | 8', 'a- → ? | 8'] });
add('stack', 'Two that add up', { cards: { a: cheaper(1, { stackableDiscount: true }), c: cheaper(2, { stackableDiscount: true }), b: 5 }, steps: ['a → a', 'c → a c', 'b → a b c | 8', 'a → b c | 7'] });
add('best', 'Two that do not: the better one counts', { cards: { a: cheaper(1), c: cheaper(2), b: 5 }, steps: ['a → a', 'c → a c', 'b → a b c | 7', 'c → a b | 6'] });
add('full', 'Not to be made cheaper', { cards: { a: cheaper(2), b: { scores: [{ value: 5, isNotDiscountable: true }] } }, steps: ['a → a', 'b → a b | 5'] });
add('wholerow', 'A whole row cheaper', { cards: { a: { discountOther: true, discountOperator: '4', discountValue: 2, isDisChoices: true, discountChoices: [], discountRows: ['$2'] } }, more: [{ b: 6 }], steps: ['a → a', 'b → a b | 7'] });
add('multid', 'Points times other points', { cards: { a: { multiplyPointtypeIsOn: true, multiplyPointtypeIsId: true, pointTypeToMultiply: ['$p'], multiplyWithThis: '$p' } }, steps: ['a → a | 100', 'a → | 10'] });
add('below', 'Uses below zero', { fixed: 42, cards: { a: multi(1, { price: 2, numMultipleTimesMinus: -1, initMultipleTimesMinus: -1 }) }, steps: ['a- → a*-1 | 12', 'a+ → | 10', 'a+ → a*1 | 8'] });
add('alone', 'A part that takes its card along', { cards: { a: { price: 1, deselectWhenNoAddon: true, addons: { x: { price: 2, deselectParent: true } } } }, steps: ['a → a | 9', 'a.x → a x | 7', 'a.x → | 10'] });
add('confirm', 'Asks first', { cards: { a: { confirmIsOn: true, wordPromptText: 'Sure?', price: 1 } }, steps: ['a → | 10', 'ok → a | 9'] });
add('ask', 'A word of the player', { words: { w: 'nobody' }, cards: { a: { textfieldIsOn: true, customTextfieldIsOn: true, idOfTheTextfieldWord: '$w', wordChangeSelect: '', wordChangeDeselect: 'nobody', wordPromptText: 'Who?', text: 'Hello, $w!' } }, steps: ['a → ? "Hello, nobody!"', 'ok:Ann → a "Hello, Ann!"', 'a → a', '[Deselect] → "Hello, nobody!"'] });

// ---- what the player sees ----
add('word', 'A word in a text', { words: { w: 'before' }, cards: { a: { textfieldIsOn: true, idOfTheTextfieldWord: '$w', wordChangeSelect: 'after', wordChangeDeselect: 'before', text: 'It is $w' } }, steps: ['a → a "It is after"', 'a → "It is before"'] });
add('bar', 'Points that come with a card', { point: { isNotShownPointBar: true, activatedId: '$a' }, cards: { a: 1, b: 1 }, steps: ['b → b | -', 'a → a b | 8', 'a → b | -'] });
add('addon', 'Parts that cost', { cards: { a: { price: 1, addons: { x: 2, y: 3 } } }, steps: ['a → a | 9', 'a.x → a x | 7', 'a.y → a x y | 4', 'a.x → a y | 6', 'a → | 10'] });
add('button', 'A button that draws', { row: { isButtonRow: true, buttonType: true, buttonRandom: true, buttonText: 'Draw', buttonRandomNumber: 1 }, cards: { a: 4, b: 4 }, steps: ['# → ? | 6'] });
add('once2', 'A button for an empty row only', { row: { isButtonRow: true, buttonType: true, buttonRandom: true, buttonText: 'Draw', buttonRandomNumber: 1, onlyIfNoChoices: true, onlyUnselectedChoices: true }, cards: { a: 4, b: 4 }, steps: ['# → ? | 6', '# → ? | 6'] });
add('result', 'What was taken, shown again', { row: { resultGroupId: '$g' }, groups: { g: ['a', 'b'] }, cards: { a: { price: 1, groups: ['$g'] }, b: { price: 2, groups: ['$g'], isNotResult: true } }, more: [{ $: { isResultRow: true, resultGroupId: '$g' } }], steps: ['a → a a | 9', 'b → a a b | 7', 'a → b | 8'] });
add('hide', 'Hides the texts of a row', { cards: { a: { isContentHidden: true, hiddenContentsRow: ['$2'], hiddenContentsType: ['3'] } }, more: [{ b: { text: 'secret' } }], steps: ['a → a !"secret"', 'a → "secret"'] });
add('dress', 'Another template, width, page, bar', { cards: { a: { changeTemplates: true, changeTemplatesList: '$b', changeToThisTemplate: '3', changeWidth: true, changeWidthList: '$b', changeToThisWidth: 'col-md-6', changeBackground: true, changedBgColorCode: '#123456', changePointBar: true, changeBarBgColorIsOn: true, changedBarBgColor: '#654321' }, b: { text: 'x', image: PICTURE } }, steps: ['a → a', 'a →'] });
add('looks', 'Five templates in a design of their own', { row: { ...own('row'), template: 2, image: PICTURE, titleText: 'text' }, cards: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`t${n}`, { template: n, image: PICTURE, text: 'text', price: 1, ...(n % 2 ? own('card') : {}), addons: { [`x${n}`]: { template: n, image: PICTURE, price: 1 } } }])), steps: ['t1 → t1 | 9', 't2 → t1 t2 | 8', 't1 → t2 | 9'] });
add('icons', 'Points with a picture and colours', { point: { iconIsOn: true, image: PICTURE, iconWidth: 20, iconHeight: 12, imageOnSide: true, imageSidePlacement: true, plussOrMinusAdded: true, pointColorsIsOn: true, positiveColor: '#00aa00', negativeColor: '#aa0000', afterText: 'coins', belowZeroNotAllowed: false }, start: 1, cards: { a: 3, b: -5 }, steps: ['a → a', 'b → a b', 'a → b'] });
add('quiet', 'Prices that are not told', { point: { isNotShownObjects: true }, cards: { a: 1, b: { scores: [{ value: 2, hideValue: true }] }, c: { hideScoreValue: true, price: 3 }, d: { scores: [{ value: 4, showScore: false }] } }, steps: ['a → a | 9', 'd → a d | 5'] });
add('hushed', 'A price without its number', { cards: { b: { scores: [{ value: 2, hideValue: true, afterText: 'some' }] }, c: { hideScoreValue: true, price: 3 }, d: { hideScoreIcon: true, scores: [{ value: 4, showScore: false }] } }, steps: ['b → b | 8', 'c → b c | 5', 'd → b c d | 1'] });
add('sale', 'A sale that says so', { cards: { a: cheaper(2, { discountShow: true, discountBeforeText: 'now', discountAfterText: 'only' }), c: cheaper(1, { discountShow: true, replaceScoreText: true, discountTextDuplicated: true, discountBeforeText: 'less', discountAfterText: '!' }), b: 5 }, steps: ['a → a "now"', 'c → a c', 'b → a b c | 7', 'a → b c | 6'] });
add('slider', 'Uses on a slider', { cards: { a: multi(4, { useSlider: true, price: 1 }), b: multi(3, { hideMultipleCounter: true, price: 1 }), c: multi(2, { hideCounterUntilSelect: true, allowSelectByClick: true, price: 1 }) }, steps: ['c → ? | 9'] });
add('lucky', 'A button that gives points', { row: { isButtonRow: true, buttonType: true, buttonText: 'Work', btnPointAddon: true, buttonTypeRadio: 'sumaddon', pointTypeRandom: '$p', randomMin: 3, randomMax: 3 }, cards: { a: 5 }, steps: ['# → | 13', 'a → a | 8', '# → a | 11'] });
add('weights', 'A button that draws by weight', { row: { isButtonRow: true, buttonType: true, buttonRandom: true, isWeightedRandom: true, buttonText: 'Draw', buttonRandomNumber: 1 }, cards: { a: { price: 4, randomWeight: 1 }, b: { price: 4, randomWeight: 50 } }, steps: ['# → ? | 6'] });
add('locked', 'Parts that wait for something', { cards: { k: 0, a: { addons: { x: { price: 2, showAddon: true, ...needs('k') }, y: { price: 1, ...needs('k') }, z: { price: 3, hideAddon: true, showAddon: true } } } }, steps: ['a → a', 'k → a k', 'a.x → a k x | 8', 'a.z → a k x z | 5', 'k → a z | 7'] });
add('frees', 'A row for the texts and pictures alone', { row: { rowJustify: 'center', width: 50, image: PICTURE, titleText: '<b>bold</b> <i>text</i>', choicesShareTemplate: true, template: 3, debugTitle: 'not shown' }, cards: { a: { image: PICTURE, text: '<u>x</u>', objectWidth: 'col-md-6', imageSourceTooltip: 'source' }, b: { image: PICTURE, addonJustify: 'end', addons: { x: { addonWidth: 'col-6', image: PICTURE, text: 'x' } } } }, steps: ['a → a', 'a →'] });
add('repaint', 'Another picture of the page', { cards: { a: { changeBackground: true, changeBgImage: true, bgImage: PICTURE }, b: { isFadeTransition: true, fadeTransitionColor: '#000000', fadeInTransitionTime: 60, fadeOutTransitionTime: 60, price: 1 } }, steps: ['a → a', 'a →', 'b → b | 9'] });
add('copy', 'A row twice', { cards: { a: { duplicateRow: true, duplicateRowId: '$2', duplicateRowPlace: '$2' } }, more: [{ b: 1 }], steps: ['a → a | 10', 'a → | 10'] });

/** What a click means to the whole game stands at the end: the rest is over by then. */
add('clear', 'Clears everything', { cards: { a: 1, b: { cleanACtivatedOnSelect: true, price: 2 }, c: { notDeselectedByClean: true, price: 3 }, d: { isAutoActive: true } }, steps: ['a → ? | 9', 'c → ? | 6', 'b → ? | 7'] });

export function zooGame() {
  const game = { version: '2.11.4', rows: [], backpack: [], pointTypes: [], groups: [], words: [], variables: [], globalRequirements: [], rowDesignGroups: [], objectDesignGroups: [] };
  const plan = [];
  for (const c of cases) {
    const full = (name) => `${c.key}-${name}`, put = (x) => JSON.parse(JSON.stringify(x).replace(/\$(\w*)/g, (_, name) => full(name)));
    const score = (one, i, id) => ({ id: full('p'), idx: `s-${id}-${i}`, value: 0, type: '', requireds: [], beforeText: 'Cost:', afterText: '', showScore: true, ...(typeof one === 'number' ? { value: one } : one) });
    const card = (name, is, parent) => {
      const { price, scores = price === undefined ? [] : [price], addons = {}, ...more } = typeof is === 'number' ? { scores: is ? [is] : [] } : is, id = full(name);
      return { id, title: name, text: '', image: '', template: 1, objectWidth: '', isActive: false, multipleUseVariable: 0, requireds: [], groups: [], objectDesignGroups: [], ...more, scores: scores.map((x, i) => score(x, i, id)),
        ...(parent ? { parentId: full(parent), isSelectable: true } : { addons: Object.entries(addons).map(([x, how]) => card(x, how, name)) }) };
    };
    const row = (id, title, cards, more = {}) => ({ id, title, titleText: '', template: 1, objectWidth: 'col-md-2', allowedChoices: 0, currentChoices: 0, requireds: [], ...more, objects: Object.entries(cards).map(([name, is]) => card(name, is)) });
    game.rows.push(...put([row(full(''), c.title, c.cards, c.row), ...c.more.map((cards, i) => { const { $: how, ...rest } = cards; return row(full(i + 2), `${c.title}, ${i + 2}`, rest, how); })]));
    game.pointTypes.push(put({ id: full('p'), name: c.key, startingSum: c.start, initValue: c.start, activatedId: '', beforeText: `${c.key}:`, afterText: '', ...c.point }));
    for (const [name, list] of Object.entries(c.groups)) game.groups.push({ id: full(name), name, elements: list.map(full) });
    for (const [name, replaceText] of Object.entries(c.words)) game.words.push({ id: full(name), replaceText });
    for (const [name, isTrue] of Object.entries(c.variables)) game.variables.push({ id: full(name), isTrue });
    for (const [name, requireds] of Object.entries(c.globals)) game.globalRequirements.push({ id: full(name), name, requireds: put(requireds) });
    plan.push({ key: c.key, title: c.title, fixed: c.fixed, steps: c.steps.map((step) => {
      const [, act, rest] = /^(\S+) →\s*(.*)$/.exec(step), [, taken, , sum, text] = /^([^|"!]*)(\|\s*(\S+))?\s*(?:"(.*)")?/.exec(rest);
      return { step, act, taken: taken.trim().split(/\s+/).filter(Boolean).sort().join(' '), sum, text: text ?? /"(.*)"/.exec(rest)?.[1], isGone: / !"/.test(rest) };
    }) });
  }
  Object.assign(game, { styling: { ...own('page').styling, backgroundColor: '#fafafa', barBackgroundColor: '#dddddd', barTextColor: '#222222' } });
  return { game, plan };
}
