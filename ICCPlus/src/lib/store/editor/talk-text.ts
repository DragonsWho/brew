// A conversation as its author sees it: conditions and cards by their names, where the project has the ids of rules
// (core/store/engine/talk.ts).
import { t } from './words.svelte';
import { choiceMap } from '$core/store/state/app.svelte';
import type { TextRule } from '$core/store/types';
import { nameFor } from './rule-text';
import { newRule, readCondition, readMarks, ruleFor, sayCondition, tidyRules, writeMarks, type WithTexts } from './text-marks';

// `{if Card}` before an answer; with a colon it is a part of the words, like in every text.
const NAMED = /\{(if|take)\s+((?:"[^"]*"|[^{}":])*)\}/g;
export function writeTalk(item: WithTexts): string {
    const by = (id: string): TextRule | undefined => item.textRules?.find((rule) => rule.id === id);
    return (item.talk ?? '').split('\n').map((line) => writeMarks(line, item)).join('\n').replace(NAMED, (whole, what, id) => {
        const rule = by(id), taken = rule?.activateThisChoice;
        const name = taken ? choiceMap.has(taken) && nameFor(taken, 'choice') : rule && sayCondition(rule);
        return name ? `{${what} ${name}}` : whole;
    });
}

/** What cannot be understood stays as typed; `errors` has the lines. */
export function readTalkText(text: string, item: WithTexts): { line: number; error: string }[] {
    const errors: { line: number; error: string }[] = [];
    const words = (line: string, n: number) => {
        const kept: string[] = [], read = readMarks(line.replace(/\{(?:if|take) (?:if|do)-\d+\}/g, (one) => `\u0001${kept.push(one) - 1}\u0001`), item);
        errors.push(...read.errors.map((error) => ({ line: n + 1, error })));
        return read.html.replace(/\u0001(\d+)\u0001/g, (_, i) => kept[i]);
    };
    item.talk = text.split('\n').map((line, n) => words(line.replace(NAMED, (whole, what, words) => {
        if (item.textRules?.some((rule) => rule.id === words.trim())) return whole;
        try {
            const requireds = readCondition(words);
            if (what === 'if') return `{if ${ruleFor(item, requireds).id}}`;
            const [{ type, reqId, required }] = requireds;
            if (requireds.length > 1 || type !== 'id' || !required || !choiceMap.has(reqId)) throw new Error(t('{take} names one card'));
            return `{take ${(item.textRules?.find((rule) => rule.activateThisChoice === reqId) ?? newRule(item, { activateThisChoice: reqId }, 'do')).id}}`;
        } catch (error) {
            errors.push({ line: n + 1, error: (error as Error).message });
            return whole;
        }
    }), n)).join('\n');
    if (!item.talk.trim()) delete item.talk;
    tidyRules(item);
    return errors;
}
