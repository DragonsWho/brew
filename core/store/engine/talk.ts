// A conversation in one card, written as one text:
//   Good evening.                 what is said first
//   > Buy a sword                 an answer of the player; what is said to it stands below
//     Five coins.
//     > Deal {take do-1}          an answer to that; {take} takes a card
//   > {if if-1} Show the staff    only while the condition is true
//     He bows. {back}             the answers beside this one are there again; {start}: the first ones
// Deeper is further to the right, or has more signs: ">>". {if} and {take} name rules in `textRules` of the card; the editor
// shows them by their names (talk-text.ts).
import { SvelteMap } from 'svelte/reactivity';
import { choiceMap } from '../state/app.svelte';
import type { Choice, ChoiceOptions, TextRule } from '../types';
import { checkRequirements } from './requirements';
import { deselectObject, selectObject } from './select';

export interface Line {
    /** Its number in the text, what a save keeps. The beginning is -1. */ n: number;
    /** What the player says. */ say: string;
    /** What is said to it. */ text: string;
    rule?: string; takes: string[]; isBack: boolean; isStart?: boolean;
    answers: Line[]; from?: Line;
}

export function readTalk(source: string): { start: Line; lines: Line[] } {
    const start: Line = { n: -1, say: '', text: '', takes: [], isBack: false, answers: [] }, lines: Line[] = [];
    let at: { line: Line; indent: number; depth: number }[] = [{ line: start, indent: -1, depth: 0 }];
    for (const raw of source.replace(/\t/g, '    ').split('\n')) {
        const indent = raw.length - raw.trimStart().length, [, signs, rest] = /^\s*(>+)\s*(.*)$/.exec(raw) ?? [];
        if (signs) {
            const isDeeper = (one: { indent: number; depth: number }) => (signs.length > 1 ? one.depth >= signs.length : one.indent >= indent);
            at = at.filter((one, i) => !i || !isDeeper(one));
            const { line: from, depth } = at.at(-1)!, line: Line = { n: lines.length, say: rest.trimEnd(), text: '', takes: [], isBack: false, answers: [], from };
            from.answers.push(line);
            lines.push(line);
            at.push({ line, indent, depth: signs.length > 1 ? signs.length : depth + 1 });
        } else {
            if (raw.trim()) at = at.filter((one, i) => !i || one.indent <= indent);
            const { line } = at.at(-1)!;
            line.text += (line.text || line === start ? '\n' : '') + raw.trim();
        }
    }
    for (const line of [start, ...lines]) {
        const take = (text: string) => text.replace(/\{(if|take|back|start)\s*([^{}\s]*)\}\s?/g, (_, what, id) => {
            if (what === 'if') line.rule = id;
            else if (what === 'take') line.takes.push(id);
            else if (what === 'back') line.isBack = true;
            else line.isStart = true;
            return '';
        }).trim();
        line.say = take(line.say);
        line.text = take(line.text);
    }
    return { start, lines };
}

/** What the player has said in each card, by the numbers of the lines. Not a part of the project; goes into saves. */
export const talks = new SvelteMap<string, number[]>();

const ruleBy = (choice: Choice, id: string | undefined): TextRule | undefined => choice.textRules?.find((rule) => rule.id === id);
const isOpen = (choice: Choice, line: Line) => !line.rule || checkRequirements(ruleBy(choice, line.rule)?.requireds ?? []);

/** The conversation as it stands: all that was said, and what can be said now. */
export function talkNow(choice: Choice) {
    const { start, lines } = readTalk(choice.talk ?? ''), said: Line[] = [];
    let now = start;
    for (const n of talks.get(choice.id) ?? []) {
        const line = lines[n];
        if (!line || line.from !== now) break; // the author has changed the text since
        said.push(line);
        now = line;
        if (now.isStart) now = start;
        while (now.isBack && now.from) now = now.from;
    }
    return { start, said, answers: now.answers.filter((line) => isOpen(choice, line)) };
}

const cardOf = (choice: Choice, id: string) => choiceMap.get(ruleBy(choice, id)?.activateThisChoice ?? '');

export async function say(choice: Choice, line: Line, options: ChoiceOptions) {
    const { said } = talkNow(choice);
    talks.set(choice.id, [...said.map(({ n }) => n), line.n]);
    for (const id of line.takes) {
        const card = cardOf(choice, id);
        if (card && !card.choice.isActive) await selectObject(card.choice, card.row, options);
    }
}
/** From the beginning; what was taken by it is given back. */
export async function startOver(choice: Choice, options: ChoiceOptions) {
    const { said } = talkNow(choice);
    talks.delete(choice.id);
    for (const id of said.flatMap((line) => line.takes).reverse()) {
        const card = cardOf(choice, id);
        if (card?.choice.isActive) await deselectObject(card.choice, card.row, options);
    }
}

// In the code of a build: "shop/TALK#0.3".
export const talkEntries = () => [...talks].filter(([id, said]) => said.length && choiceMap.has(id)).map(([id, said]) => `${id}/TALK#${said.join('.')}`);
export function readTalkEntry(entry: string): boolean {
    const [id, said] = entry.split('/TALK#');
    if (said === undefined) return false;
    if (choiceMap.has(id)) talks.set(id, said.split('.').map(Number).filter(Number.isInteger));
    return true;
}
