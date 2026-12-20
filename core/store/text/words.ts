import { type Word } from '../types';
import { app, pointTypeMap, choiceMap, wordMap } from '../state/app.svelte';

let preWords: Word[] = [];
let cachedRegex: RegExp;
function checkWordChange() {
    if (preWords.length !== app.words.length) return true;
    for (let i = 0; i < preWords.length; i++) {
        if (preWords[i].id !== app.words[i].id) return true;
        if (preWords[i].replaceText !== app.words[i].replaceText) return true;
    }
    return false;
}
function getCombinedRegex() {
    if (checkWordChange()) {
        preWords = JSON.parse(JSON.stringify(app.words));
        cachedRegex = new RegExp(app.words.map(key => key.id).sort((a, b) => b.length - a.length).map(id => id.replace(/[-[\]/{}()*+?.\\^$|]/g, '\\$&')).join('|'),'g');
    }
    return cachedRegex;
}
export function replaceText(str: string) {
    let text = str;
    if (app.words) {
        text = text.replace(getCombinedRegex(), (match) => {
            const point = pointTypeMap.get(match);
            if (typeof point !== 'undefined') {
                const value = point.startingSum % 1 === 0 ? point.startingSum : parseFloat(point.startingSum.toFixed(typeof point.decimalPlaces !== 'undefined' ? point.decimalPlaces : 2));
                return value.toString();
            } else {
                const cMap = choiceMap.get(match);
                if (typeof cMap !== 'undefined') {
                    const multiChoice = cMap.choice;
                    if (multiChoice.isSelectableMultiple && multiChoice.isMultipleUseVariable) {
                        return multiChoice.multipleUseVariable.toString();
                    }
                } else {
                    const word = wordMap.get(match);
                    if (typeof word !== 'undefined') {
                        return word.replaceText;
                    }
                }
            }
            return match;
        });
    }
    return text;
}
