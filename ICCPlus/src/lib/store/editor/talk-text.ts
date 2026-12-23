// A conversation as its author sees it: conditions and cards by their names, where the project has the ids of rules
// (core/store/engine/talk.ts).
import { choiceMap } from '$core/store/state/app.svelte';
import type { TextRule } from '$core/store/types';
import { nameFor } from './rule-text';
import { newRule, readCondition, ruleFor, sayCondition, tidyRules, type WithTexts } from './text-marks';

const NAMED = /\{(if|take)\s+([^{}]*)\}/g;
export function writeTalk(item: WithTexts): string {
    const by = (id: string): TextRule | undefined => item.textRules?.find((rule) => rule.id === id);
    return (item.talk ?? '').replace(NAMED, (whole, what, id) => {
        const rule = by(id), taken = rule?.activateThisChoice;
        const name = taken ? choiceMap.has(taken) && nameFor(taken, 'choice') : rule && sayCondition(rule);
        return name ? `{${what} ${name}}` : whole;
    });
}

/** What cannot be understood stays as typed; `errors` has the lines. */
export function readTalkText(text: string, item: WithTexts): { line: number; error: string }[] {
    const errors: { line: number; error: string }[] = [];
    item.talk = text.split('\n').map((line, n) => line.replace(NAMED, (whole, what, words) => {
        if (item.textRules?.some((rule) => rule.id === words.trim())) return whole;
        try {
            const requireds = readCondition(words);
            if (what === 'if') return `{if ${ruleFor(item, requireds).id}}`;
            const [{ type, reqId, required }] = requireds;
            if (requireds.length > 1 || type !== 'id' || !required || !choiceMap.has(reqId)) throw new Error('{take} names one card');
            return `{take ${(item.textRules?.find((rule) => rule.activateThisChoice === reqId) ?? newRule(item, { activateThisChoice: reqId }, 'do')).id}}`;
        } catch (error) {
            errors.push({ line: n + 1, error: (error as Error).message });
            return whole;
        }
    })).join('\n');
    if (!item.talk.trim()) delete item.talk;
    tidyRules(item);
    return errors;
}
