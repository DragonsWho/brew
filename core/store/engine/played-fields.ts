// Which fields of a project play writes, and never an author.

// Runtime state the engine keeps on project objects: never an edit.
export const PLAY = new Set(['isActive', 'activated', 'activatedFrom', 'forcedActivated', 'cancelForcedActivated', 'multipleUseVariable',
    'selectedThisManyTimesProp', 'currentChoices', 'isActiveMul', 'isActiveMulMinus', 'setValue', 'mulValue',
    'appliedDisChoices', 'discountIsOn', 'discountScore', 'appliedDiscount', 'discounts', 'discountTextA', 'discountTextB',
    'templateStack', 'defaultTemplate', 'widthStack', 'defaultWidth', 'defaultImage', 'activatedRandom', 'activatedRandomMul',
    'numDiscountChoices', 'isEditModeOn', 'isSimpleEditMode', 'version', 'index']);

// Fields whose name alone does not tell: what a discount leaves on a price is the author's own on a card; and more that play leaves on a card.
const OF_SCORE = new Set(['discountShow', 'tmpDiscount', 'tmpDisScore', 'dupTextA', 'dupTextB', 'discountedFrom', 'discountScoreCal', 'notStackableDiscount', 'discountBeforeText', 'discountAfterText', 'isChangeDiscount',
    'hideDisValue', 'hideDisIcon', 'discountNum', 'replaceText', 'paid']);
const OF_CHOICE = new Set(['multiplyPointtypeIsOnCheck', 'dividePointtypeIsOnCheck', 'setPointtypeIsOnCheck', 'startingSumAtMultiply', 'startingSumAtDivide', 'startingSumAtSet', 'selectDelayTimer', 'deselectDelayTimer']);
export const isScore = (o: object): boolean => 'idx' in o;
export const PLAYED = { score: new Set([...PLAY, ...OF_SCORE]), choice: new Set([...PLAY, ...OF_CHOICE]) };
/** Is this field of this object (a price, or anything else) only play's? */
export const isPlayed = (o: object, key: string) => PLAYED[isScore(o) ? 'score' : 'choice'].has(key);
// The same for the page's colours and background: [stack on app, start value on app, field of app.styling].
export const STYLE: [string, string, string][] = [['bgColorStack', 'defaultBgColor', 'backgroundColor'], ['bgImageStack', 'defaultBgImage', 'backgroundImage'],
    ['barBgColorStack', 'defaultBarBgColor', 'barBackgroundColor'], ['barTextColorStack', 'defaultBarTextColor', 'barTextColor'],
    ['barIconColorStack', 'defaultBarIconColor', 'barIconColor']];
for (const [stack, start] of STYLE) for (const set of [PLAY, PLAYED.choice]) set.add(stack).add(start);

/** These change what the player sees, never how a card behaves. */
export const PLAIN = /^(title|text|titleText|debugTitle|image|imageLink|textRules|isPrivateStyling|private\w+|editor\w*|customCSS|custom\w*Fonts|googleFonts|styling|textStyles|beforeText|afterText|name)$/;
