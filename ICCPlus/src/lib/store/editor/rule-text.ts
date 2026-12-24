// Requirements as text, one a line, all of them needed:
//   "The forest"                      a choice (its title or its id) or a variable
//   not "The river"
//   2 of ("Lake", "Mill", "Town")     also: "Lake" or "Mill"
//   gold >= mana * 2 + 5              points; uses("Apple"): how often a choice is taken
//   taken(row "Places") >= 2          choices taken in rows or groups; taken() in the whole game
//   shared("Rich")                    a shared (global) requirement
//   word("hero") = "Bob" or "Ann"
//   if "The forest": gold > 3         the second part counts only while the first is true
//   formula {point:gold} > 3
// What cannot be written stays as it is: `keep 1`. The engine knows nothing of this: the text is only another view of
// the same requirements. Whatever is written the same as before keeps its object with all display settings.

import { t } from './words.svelte';
import { app, choiceMap, globalReqMap, groupMap, pointTypeMap, rowMap, variableMap, wordMap } from '$core/store/state/app.svelte';
import { CHOICE, GROUP, NUMBER, POINT, ROW } from '$core/store/constants';
import { plainText } from '$core/store/text/html';
import type { MoreReq, Requireds } from '$core/store/types';
import { isWritten, newRequirement, wordsFor } from './requirements';

type Kind = 'choice' | 'point' | 'row' | 'group' | 'shared' | 'word';
const TITLES: Record<Kind, () => Iterable<[string, string | undefined]>> = {
    choice: () => [...[...choiceMap].map(([id, { choice }]): [string, string] => [id, choice.title]), ...[...variableMap.keys()].map((id): [string, string] => [id, id])],
    point: () => [...pointTypeMap].map(([id, point]) => [id, point.name]),
    row: () => [...rowMap].map(([id, row]) => [id, row.title]),
    group: () => [...groupMap].map(([id, group]) => [id, group.name]),
    shared: () => [...globalReqMap].map(([id, req]) => [id, req.name]),
    word: () => [...wordMap.keys()].map((id) => [id, id]),
};
const NAMED = { choice: 'choice', point: 'kind of points', row: 'row', group: 'group', shared: 'shared requirement', word: 'word' };
// Titles are HTML; a big game has thousands, and the text is read again with every key.
const neatTitles = new Map<string, string>();
function neat(title = '') {
    let text = neatTitles.get(title);
    if (text === undefined) neatTitles.set(title, text = plainText(title).replace(/["\s]+/g, ' ').trim());
    return text;
}
const same = (title: string) => title.toLowerCase();

/** The names of the project, once per text. */
function lookUp() {
    const ids = {} as Record<Kind, Map<string, string>>, titles = {} as Record<Kind, Map<string, string[]>>;
    for (const kind of Object.keys(TITLES) as Kind[]) {
        ids[kind] = new Map();
        titles[kind] = new Map();
        for (const [id, title] of TITLES[kind]()) {
            const name = neat(title);
            ids[kind].set(id, name);
            const list = titles[kind].get(same(name));
            if (list) list.push(id);
            else titles[kind].set(same(name), [id]);
        }
    }
    const find = (kind: Kind, name: string) => {
        const list = ids[kind].has(name) ? [name] : titles[kind].get(same(neat(name))) ?? [];
        // A row of the backpack often has the name of a row on the page: that one is meant.
        const onPage = kind === 'row' && list.length > 1 ? list.filter((id) => app.rows.some((row) => row.id === id)) : [];
        return onPage.length === 1 ? onPage : list;
    };
    return {
        find,
        write(kind: Kind, id: string) {
            const name = ids[kind].get(id);
            const text = name && name.length <= 60 && find(kind, name).join() === id ? name : id;
            return kind === 'point' && /^[\p{L}_][\p{L}\p{N}_]*$/u.test(text) && !WORDS.has(same(text)) ? text : `"${text}"`;
        },
    };
}
type Names = ReturnType<typeof lookUp>;
const WORDS = new Set(['not', 'of', 'or', 'and', 'if', 'missing', 'keep', 'formula', 'taken', 'uses', 'shared', 'word', 'row', 'group']);
const COMPARE: Record<string, string> = { 1: '>', 2: '>=', 3: '=', 4: '<=', 5: '<', 6: '!=' };
const MATH: Record<string, string> = { 1: '+', 2: '-', 3: '*', 4: '/', 5: '%' };
const OPPOSITE: Record<string, string> = { 1: '4', 2: '5', 3: '6', 4: '1', 5: '2', 6: '3' };
const codeOf = (map: Record<string, string>, sign: string) => Object.keys(map).find((code) => map[code] === sign);

// ---- requirements -> text ----

class Unwritable extends Error {}
const known = (kind: Kind, id: string | undefined, names: Names) => {
    if (!id || names.find(kind, id).join() !== id || /["\n]/.test(id)) throw new Unwritable();
    return names.write(kind, id);
};
const takenIn = (kind: 'row' | 'group', ids: string[] | undefined, names: Names) => {
    if (!ids?.length) throw new Unwritable();
    return `taken(${ids.map((id) => `${kind} ${known(kind, id, names)}`).join(', ')})`;
};
function term(kind: number | undefined, number: number | undefined, id: string | undefined, targets: string[] | undefined, names: Names) {
    switch (kind) {
        case NUMBER: if (typeof number !== 'number' || !(number >= 0)) throw new Unwritable(); return `${number}`;
        case POINT: return known('point', id, names);
        case CHOICE: return `uses(${known('choice', id, names)})`;
        case ROW: return takenIn('row', targets, names);
        case GROUP: return takenIn('group', targets, names);
    }
    throw new Unwritable();
}
function comparison(req: Requireds, names: Names) {
    const left = req.type === 'choice' ? `uses(${known('choice', req.reqId, names)})` : req.type === 'selFromRows' ? takenIn('row', req.selRows, names)
        : req.type === 'selFromGroups' ? takenIn('group', req.selGroups, names) : req.type === 'selFromWhole' ? 'taken()' : known('point', req.reqId, names);
    const sign = COMPARE[req.operator ?? ''];
    // The engine reads a choice as the first number on the right as 0 (known-issues #38).
    if (!req.required || !sign || req.cmpType === CHOICE) throw new Unwritable();
    const first = req.cmpType === NUMBER && req.reqPoints < 0 ? `-${-req.reqPoints}` : term(req.cmpType, req.reqPoints, req.reqId1, req.selTargets, names);
    return `${left} ${sign} ${first}${(req.more ?? []).map((more) => {
        if ((more.priority ?? 1) !== 1) throw new Unwritable();
        return ` ${MATH[more.operator || '1']} ${term(more.cmpType, more.points, more.id, more.selTargets, names)}`;
    }).join('')}`;
}
function bare(req: Requireds, names: Names): string {
    const not = req.required ? '' : 'not ';
    switch (req.type) {
        case 'id': {
            const [id, times] = req.reqId.split('/ON#');
            const name = known('choice', id, names);
            if (times === undefined) return not + name;
            if (!/^[1-9]\d*$/.test(times)) throw new Unwritable();
            return `${not}${name} x${times}`;
        }
        case 'gid': return `${not}shared(${known('shared', req.reqId, names)})`;
        case 'word': {
            const texts = (req.orRequired ?? []).map(({ req: text }) => text);
            if (!texts.length || texts.some((text) => text === undefined || /["\n]/.test(text))) throw new Unwritable();
            return `word(${known('word', req.reqId, names)}) ${req.required ? '=' : '!='} ${texts.map((text) => `"${text}"`).join(' or ')}`;
        }
        case 'or': return `${req.orNum ?? 1} ${req.required ? '' : 'missing '}of (${(req.orRequireds ?? []).map((x) => write(x, names)).join(', ')})`;
        case 'custom': if (!req.required || !req.reqId.trim() || /\n/.test(req.reqId)) throw new Unwritable(); return `formula ${req.reqId.trim()}`;
    }
    return comparison(req, names);
}
function write(req: Requireds, names: Names): string {
    if (!req.requireds?.length) return bare(req, names);
    return `if ${req.requireds.map((when) => {
        const text = write(when, names);
        if (/^(if|formula)\b/.test(text)) throw new Unwritable();
        return text;
    }).join(' and ')}: ${bare(req, names)}`;
}

/** One of some choices, the way people say it. */
const isEither = (req: Requireds) => req.type === 'or' && req.required && !req.requireds?.length && Number(req.orNum ?? 1) === 1 && (req.orRequireds?.length ?? 0) > 1 && req.orRequireds!.every((x) => x.type === 'id' && !x.requireds?.length);

/** `kept`: what the text only points at, by number. */
/** The names of the project as they are now, to write many lists at once. */
export const namesNow = () => lookUp();
export function writeRules(list: Requireds[], names = lookUp()) {
    const kept: Requireds[] = [];
    const text = list.map((req) => {
        try {
            const line = isEither(req) ? req.orRequireds!.map((x) => write(x, names)).join(' or ') : write(req, names);
            if (/^if .*: formula|[(,] (if|formula)\b|\((if|formula)\b/.test(line)) throw new Unwritable();
            return line;
        } catch (error) {
            if (!(error instanceof Unwritable)) throw error;
            kept.push(req);
            return `keep ${kept.length}`;
        }
    }).join('\n');
    return { text, kept };
}

// ---- text -> requirements ----

export class RuleError extends Error {
    constructor(message: string, public line = 0) { super(message); }
}
type Token = { kind: 'name' | 'text' | 'number' | 'sign'; text: string };
const TOKEN = /\s*(?:"([^"]*)"|(\d+(?:\.\d+)?)(?![\p{L}\p{N}_-])|([\p{L}\p{N}_](?:[\p{L}\p{M}\p{N}_]|-(?=[\p{L}\p{N}_]))*)|(>=|<=|!=|==|≥|≤|≠|[-+*/%(),:=<>]))/uy;
const SIGNS: Record<string, string> = { '≥': '>=', '≤': '<=', '≠': '!=', '==': '=' };
function tokens(line: string) {
    const result: Token[] = [];
    TOKEN.lastIndex = 0;
    while (line.slice(TOKEN.lastIndex).trim()) {
        const at = TOKEN.lastIndex;
        const match = TOKEN.exec(line);
        if (!match) throw new RuleError(line.slice(at).trim().startsWith('"') ? t('A name is missing its closing "') : t('Cannot read "{}"', line.slice(at).trim().slice(0, 20)));
        const [, text, number, name, sign] = match;
        result.push(text !== undefined ? { kind: 'text', text } : number !== undefined ? { kind: 'number', text: number } : name !== undefined ? { kind: 'name', text: name } : { kind: 'sign', text: SIGNS[sign] ?? sign });
    }
    return result;
}

function negate(req: Requireds): Requireds {
    if (req.requireds.length) throw new RuleError(t('"not" cannot stand before an "if"'));
    if (COMPARE[req.operator ?? '']) return { ...req, operator: OPPOSITE[req.operator!] };
    if (req.type === 'or') return { ...req, required: !req.required, orNum: req.orRequireds!.length - (req.orNum ?? 1) + 1 };
    return { ...req, required: !req.required };
}
const oneOf = (list: Requireds[], orNum: number) => list.length === 1 && orNum === 1 ? list[0] : newRequirement('or', { orRequireds: list, orNum });

function parser(line: string, names: Names) {
    const list = tokens(line);
    let at = 0;
    const is = (text: string, ahead = 0) => list[at + ahead]?.kind !== 'text' && list[at + ahead]?.text.toLowerCase() === text;
    const skip = (text: string) => is(text) && !!++at;
    const need = (text: string) => { if (!skip(text)) throw new RuleError(list[at] ? t('"{}" is missing before "{}"', text, list[at].text) : t('"{}" is missing at the end', text)); };
    function name(kind: Kind) {
        const token = list[at];
        if (!token || token.kind === 'sign') throw new RuleError(t('The name of a {} is missing', t(NAMED[kind])));
        const ids = names.find(kind, token.text);
        if (!ids.length) throw new RuleError(t('There is no {} "{}"', t(NAMED[kind]), token.text));
        if (ids.length > 1) throw new RuleError(t('{} have the name "{}". Use an id: {}', ids.length, token.text, ids.slice(0, 3).join(', ')));
        at++;
        return ids[0];
    }
    function inside<T>(read: () => T) {
        need('(');
        const result = read();
        need(')');
        return result;
    }
    function places() {
        const targets: string[] = [];
        let kind: 'row' | 'group' | undefined;
        inside(() => {
            if (is(')')) return;
            do {
                const next = skip('row') ? 'row' : skip('group') ? 'group' : kind ?? (names.find('row', list[at]?.text ?? '').length ? 'row' : 'group');
                if (kind && next !== kind) throw new RuleError(t('Rows and groups cannot be counted together: use two taken(…)'));
                targets.push(name(kind = next));
            } while (skip(','));
        });
        return { kind, targets };
    }
    function value(): Omit<MoreReq, 'operator' | 'priority'> {
        if (list[at]?.kind === 'number') return { type: 'points', cmpType: NUMBER, points: Number(list[at++].text) };
        if (is('uses') && is('(', 1)) { at++; return { type: 'id', cmpType: CHOICE, id: inside(() => name('choice')) }; }
        if (is('taken') && is('(', 1)) {
            at++;
            const { kind, targets } = places();
            if (!kind) throw new RuleError(t('taken() of the whole game can only stand on the left'));
            return { type: 'id', cmpType: kind === 'row' ? ROW : GROUP, selTargets: targets };
        }
        return { type: 'id', cmpType: POINT, id: name('point') };
    }
    const signHere = () => list[at]?.kind === 'sign' ? codeOf(COMPARE, list[at].text) : undefined;
    function compared(left: Partial<Requireds> & { type: string }) {
        const operator = signHere();
        if (!operator) throw new RuleError(t('Compare it with a number: >=, <=, =, <, >'));
        at++;
        const minus = skip('-');
        const first = value();
        if (minus && first.cmpType !== NUMBER) throw new RuleError(t('Write 0 - … instead of a minus in front'));
        const req = newRequirement(left.type, { ...left, operator, cmpType: first.cmpType });
        if (first.cmpType === NUMBER) req.reqPoints = minus ? -first.points! : first.points!;
        else if (first.cmpType === POINT) req.reqId1 = first.id!;
        else if (first.selTargets) req.selTargets = first.selTargets;
        else Object.assign(req, { cmpType: NUMBER, reqPoints: 0, more: [{ operator: '1', priority: 1, ...first }] }); // known-issues #38
        for (let code; list[at]?.kind === 'sign' && (code = codeOf(MATH, list[at].text)); ) {
            at++;
            req.more!.push({ operator: code, priority: 1, ...value() });
        }
        return req;
    }
    function one(): Requireds {
        if (skip('not')) return negate(one());
        if (is('(')) return inside(either);
        if (list[at]?.kind === 'number' && (is('of', 1) || is('missing', 1))) {
            const orNum = Number(list[at++].text), required = !skip('missing');
            need('of');
            const orRequireds = inside(() => {
                const all: Requireds[] = [];
                if (!is(')')) do all.push(either()); while (skip(','));
                return all;
            });
            return newRequirement('or', { required, orRequireds, orNum });
        }
        if (is('(', 1) && list[at].kind === 'name') {
            if (skip('shared')) return newRequirement('gid', { reqId: inside(() => name('shared')) });
            if (skip('uses')) return compared({ type: 'choice', reqId: inside(() => name('choice')) });
            if (skip('taken')) {
                const { kind, targets } = places();
                return compared(kind === 'row' ? { type: 'selFromRows', selRows: targets } : kind === 'group' ? { type: 'selFromGroups', selGroups: targets } : { type: 'selFromWhole' });
            }
            if (skip('word')) {
                const reqId = inside(() => name('word')), required = !is('!=');
                if (!skip('!=')) need('=');
                const orRequired: { req: string }[] = [];
                do {
                    if (list[at]?.kind !== 'text') throw new RuleError(t('Put the text of the word in "quotes"'));
                    orRequired.push({ req: list[at++].text });
                } while (list[at + 1]?.kind === 'text' && !names.find('choice', list[at + 1].text).length && skip('or'));
                return newRequirement('word', { reqId, required, orRequired });
            }
            throw new RuleError(t('"{}(…)" is unknown: shared, uses, taken, word', list[at].text));
        }
        at++;
        const isCompared = signHere();
        at--;
        if (isCompared) return compared({ type: 'points', reqId: name('point') });
        const reqId = name('choice');
        const times = list[at]?.kind === 'name' && /^x([1-9]\d*)$/i.exec(list[at].text)?.[1];
        if (times) at++;
        return newRequirement('id', { reqId: times ? `${reqId}/ON#${times}` : reqId });
    }
    // "and" inside "or" has no form of its own: "2 of (a, b)" says it.
    function both() {
        const all = [one()];
        while (skip('and')) all.push(one());
        return all;
    }
    const joined = (all: Requireds[]) => oneOf(all, all.length);
    function either(first = both()): Requireds {
        const all = [joined(first)];
        while (skip('or')) all.push(joined(both()));
        return oneOf(all, 1);
    }
    return (): Requireds[] => {
        let when: Requireds[] = [];
        if (skip('if')) {
            when = both();
            if (is('or')) when = [either(when)];
            need(':');
        }
        let result = both();
        if (is('or')) result = [either(result)];
        if (at < list.length) throw new RuleError(t('"{}" is not expected here', list[at].text));
        for (const req of result) req.requireds = copy(when);
        return result;
    };
}
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

/** The requirements of the text. `old`: the list it was written from, `kept` as given by writeRules. */
export function readRules(text: string, old: Requireds[] = [], kept: Requireds[] = []): Requireds[] {
    const names = lookUp();
    // An unchanged requirement stays the same object, wherever it now stands.
    const before = new Map<string, Requireds[]>();
    const spell = (req: Requireds) => { try { return write(req, names); } catch { return undefined; } };
    for (const req of old) {
        const line = spell(req);
        if (line !== undefined) before.set(line, [...before.get(line) ?? [], req]);
    }
    const showRequired = old.length ? old.some((req) => req.showRequired) : isWritten();
    return text.split('\n').flatMap((line, i) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return [];
        try {
            const keep = /^keep (\d+)$/i.exec(trimmed);
            if (keep) {
                const req = kept[Number(keep[1]) - 1];
                if (!req) throw new RuleError(t('There is no {}', trimmed));
                return [req];
            }
            const formula = /^formula\s+(.+)$/i.exec(trimmed);
            const list = formula ? [newRequirement('custom', { reqId: formula[1] })] : parser(trimmed, names)();
            return list.map((req) => before.get(spell(req) ?? '')?.shift() ?? Object.assign(req, { showRequired }, wordsFor(req)));
        } catch (error) {
            if (error instanceof RuleError) error.line = i + 1;
            throw error;
        }
    });
}

/** How to write this one. */
export const nameFor = (id: string, kind: 'choice' | 'point') => lookUp().write(kind, id);

/** Names for what is being typed: `word` is the part before the cursor. */
export function suggest(word: string, count = 6) {
    const text = same(neat(word.replace(/^"/, '')));
    if (!text) return [];
    const names = lookUp(), result: { text: string; kind: string }[] = [];
    for (const kind of ['point', 'choice', 'row', 'group', 'shared', 'word'] as Kind[]) {
        for (const [id, title] of TITLES[kind]()) {
            if (!same(neat(title)).includes(text) && !same(id).includes(text)) continue;
            const name = names.write(kind, id);
            result.push({ kind: NAMED[kind], text: kind === 'choice' || kind === 'point' ? name : kind === 'row' || kind === 'group' ? `taken(${kind} ${name})` : `${kind}(${name})` });
            if (result.length === count) return result;
        }
    }
    return result;
}
