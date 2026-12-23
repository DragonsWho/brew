// What an author types instead of clicking, turned into HTML when the writing ends:
//   **bold**  *slanted*  __underlined__  !!shout!!  2##any style by its number##
//   {if Mage: You feel the magic. | You see only dust.}      {hint mana: What spells cost.}
// Two signs in the middle of common writing ("Wow!! Really!!") are left alone: a mark stands before a word and closes after one.
import type { Requireds, TextRule } from '$core/store/types';
import { memories } from './deeds';
import { RULE, ruleOf } from '$core/store/text/living';
import { RuleError, readRules, suggest, writeRules } from './rule-text';
import { allStyles, classOf, useStyle } from './text-styles';

export interface WithTexts { textRules?: TextRule[]; title?: string; text?: string; titleText?: string; talk?: string }

const decode = (html: string) => { const at = document.createElement('textarea'); at.innerHTML = html; return at.value; };
const encode = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A condition in words. `Warrior` and `The old key` do without quotes when they are the whole of it. */
export function readCondition(words: string): Requireds[] {
    const text = decode(words.replace(/<[^>]*>/g, '')).replace(/[“”„]/g, '"').trim();
    if (!text) throw new RuleError('Say after "if" which card is needed');
    try { return readRules(text); } catch (error) {
        const [, not = '', name] = /^(not\s+)?([^"]+)$/i.exec(text) ?? [];
        if (!name) throw error;
        const memory = memories().find((point) => point.name.toLowerCase() === name.trim().toLowerCase());
        if (memory) return readRules(`"${memory.name}" ${not ? '< 1' : '>= 1'}`);
        try { return readRules(`${not}"${name}"`); } catch { throw error; }
    }
}
/** The other way, or nothing where words cannot say it. */
export function sayCondition(rule: TextRule): string | undefined {
    const { text, kept } = writeRules(rule.requireds ?? []);
    return kept.length || !text ? undefined : text.trim().split('\n').join(' and ');
}

export function newRule(item: WithTexts, rule: Partial<TextRule>, prefix = 'if'): TextRule {
    item.textRules ??= [];
    let n = 1;
    while (item.textRules.some(({ id }) => id === `${prefix}-${n}`)) n++;
    item.textRules.push({ id: `${prefix}-${n}`, requireds: [], ...rule });
    return item.textRules.at(-1)!;
}
/** The one that says the same, or a new one. */
export function ruleFor(item: WithTexts, requireds: Requireds[]): TextRule {
    const said = sayCondition({ id: '', requireds });
    return item.textRules?.find((rule) => said && !rule.activateThisChoice && sayCondition(rule) === said) ?? newRule(item, { requireds });
}

/** Rules no text names go; words whose condition was left empty are common words again. */
export function tidyRules(item: WithTexts) {
    if (!item.textRules) return;
    const isEmpty = (id: string) => { const rule = item.textRules!.find((one) => one.id === id); return !rule || !rule.requireds?.length && !rule.activateThisChoice; };
    let all = item.talk ?? '';
    for (const prop of ['title', 'text', 'titleText'] as const) {
        if (typeof item[prop] !== 'string' || !/data-(if|not)=/.test(item[prop])) continue;
        const template = document.createElement('template');
        template.innerHTML = item[prop];
        const empty = [...template.content.querySelectorAll(RULE)].filter((el) => isEmpty(ruleOf(el)));
        for (const el of empty) { if (el.hasAttribute('data-not')) el.remove(); else el.replaceWith(...el.childNodes); }
        if (empty.length) item[prop] = template.innerHTML;
        all += item[prop];
    }
    const left = item.textRules.filter(({ id }) => new RegExp(`(data-if|data-not)="${id}"|\\{(if|take)\\s+${id}\\}`).test(all));
    if (left.length !== item.textRules.length) item.textRules = left;
    if (!item.textRules.length) delete item.textRules;
}

/** Where the brace opened at `from` closes, and the signs between that are not inside quotes, tags or other braces. */
function inside(html: string, from: number) {
    let depth = 0, isQuoted = false;
    const bars: number[] = [];
    let colon = -1;
    for (let i = from; i < html.length; i++) {
        if (html[i] === '<') { const end = html.indexOf('>', i); if (end < 0) return; i = end; continue; }
        if (html.startsWith('&quot;', i)) { isQuoted = !isQuoted; i += 5; continue; }
        if (colon < 0 && /["“”]/.test(html[i])) isQuoted = html[i] === '“' || html[i] === '"' && !isQuoted;
        if (isQuoted && colon < 0) continue;
        if (html[i] === '{') depth++;
        else if (html[i] === '}' && !--depth) return { end: i, colon, bars };
        else if (depth === 1 && html[i] === ':' && colon < 0) colon = i;
        else if (depth === 1 && html[i] === '|' && html[i + 1] !== '|' && html[i - 1] !== '|' && colon >= 0) bars.push(i);
    }
}
const isWhole = (html: string) => {
    const open: string[] = [];
    for (const [, slash, tag] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/gi)) {
        if (/^(br|img|hr|wbr)$/i.test(tag)) continue;
        if (!slash) open.push(tag);
        else if (open.pop() !== tag) return false;
    }
    return !open.length;
};

function braces(html: string, item: WithTexts, errors: string[]): string {
    let out = '', from = 0;
    for (const start of html.matchAll(/\{(if|hint)(?:\s|&nbsp;)+/gi)) {
        if (start.index < from) continue;
        const at = inside(html, start.index), what = start[1].toLowerCase();
        if (!at || at.colon < 0) { errors.push(at ? `Write it with a colon: {${what} ${html.slice(start.index + start[0].length, at.end).trim() || (what === 'if' ? 'Card' : 'word')}: ${what === 'if' ? 'the words' : 'what it means'}}` : `A } is missing after {${what}`); continue; }
        const head = html.slice(start.index + start[0].length, at.colon), body = html.slice(at.colon + 1, at.end);
        let next: string | undefined;
        if (what === 'hint') next = `<span data-tip="${encode(decode(body.replace(/<[^>]*>/g, '')).trim())}">${head.trim()}</span>`;
        else try {
            const bar = at.bars[0], yes = bar === undefined ? body : html.slice(at.colon + 1, bar), no = bar === undefined ? '' : html.slice(bar + 1, at.end).replace(/^\s*else:?/i, '');
            if (isWhole(yes) && isWhole(no)) {
                const { id } = ruleFor(item, readCondition(head)), trim = (part: string) => part.replace(/^(\s|&nbsp;)+|(\s|&nbsp;)+$/g, '');
                next = `<span data-if="${id}">${braces(trim(yes), item, errors)}</span>${no ? `<span data-not="${id}">${braces(trim(no), item, errors)}</span>` : ''}`;
            }
        } catch (error) { errors.push((error as Error).message); }
        if (next === undefined) continue;
        out += html.slice(from, start.index) + next;
        from = at.end + 1;
    }
    return out + html.slice(from);
}

const escaped = (text: string) => text.replace(/[-[\]/{}()*+?.\\^$|]/g, '\\$&');
function marks(html: string): string {
    const list = allStyles(), styled = (n: number) => (words: string) => { useStyle(list[n]); return `<span class="${classOf(list[n])}">${words}</span>`; };
    const all: [string, string, (words: string) => string][] = [
        ...list.flatMap((_, n): typeof all => [[`${n + 1}##`, '##', styled(n)]]),
        ...list.flatMap((style, n): typeof all => (style.mark ? [[style.mark, style.mark, styled(n)]] : [])),
        ['**', '**', (words) => `<b>${words}</b>`], ['__', '__', (words) => `<u>${words}</u>`], ['*', '*', (words) => `<i>${words}</i>`],
    ];
    // One inside another: the outer pair is seen only when the inner one has become a tag.
    for (let last = ''; last !== html;) for (const [open, close, wrap] of (last = html, all)) {
        if (!html.includes(open)) continue;
        // Never inside a tag; the words begin and end with something other than a space.
        const find = new RegExp(`<[^>]*>|(?<=^|[\\s>(“"'«—–-]|&nbsp;|&quot;)${escaped(open)}(?![\\s${escaped(close[0])}]|&nbsp;)((?:<[^>]*>|(?!${escaped(close)})[^<\\n])*?)(?<![\\s${escaped(close[0])}]|&nbsp;)${escaped(close)}(?=$|[\\s<.,!?:;)”"'»…—–-]|&nbsp;|&quot;)`, 'g');
        html = html.replace(find, (whole, words) => (words === undefined || !isWhole(words) ? whole : wrap(words)));
    }
    return html;
}

/** The text with everything typed turned into what it means. What cannot be read stays as typed, and `errors` says why. */
export function readMarks(html: string, item: WithTexts): { html: string; errors: string[] } {
    const errors: string[] = [];
    if (!/[{*!~|=_#]/.test(html) && !allStyles().some(({ mark }) => mark && html.includes(mark))) return { html, errors };
    return { html: marks(braces(html, item, errors)), errors };
}

/** The other way: tags as they would be typed. What has no mark keeps its tag. */
export function writeMarks(html: string, item: WithTexts): string {
    if (!html.includes('<')) return html;
    const template = document.createElement('template');
    template.innerHTML = html;
    const list = allStyles();
    const write = (at: Node): string => [...at.childNodes].map((node) => {
        if (!(node instanceof Element)) return node.textContent ?? '';
        const words = write(node), id = ruleOf(node), rule = item.textRules?.find((one) => one.id === id), said = rule && sayCondition(rule), n = list.findIndex((one) => node.className === classOf(one));
        if (node.hasAttribute('data-if') && said) {
            const next = node.nextSibling;
            return `{if ${said}: ${words}${next instanceof Element && next.getAttribute('data-not') === id ? ` | ${write(next)}` : ''}}`;
        }
        if (node.hasAttribute('data-not') && said) return (node.previousSibling as Element | null)?.getAttribute?.('data-if') === id ? '' : `{if not (${said}): ${words}}`;
        if (node.hasAttribute('data-tip')) return `{hint ${words}: ${node.getAttribute('data-tip')}}`;
        if (n >= 0) return list[n].mark ? `${list[n].mark}${words}${list[n].mark}` : `${n + 1}##${words}##`;
        const sign = { B: '**', STRONG: '**', I: '*', EM: '*', U: '__' }[node.tagName];
        if (sign && !node.attributes.length) return sign + words + sign;
        const shell = (node.cloneNode() as Element).outerHTML, end = `</${node.tagName.toLowerCase()}>`;
        return shell.endsWith(end) ? shell.slice(0, -end.length) + words + end : shell;
    }).join('');
    return write(template.content);
}

export interface Offer { label: string; insert: string; /** So many letters before the cursor give way to it. */ cut: number }
/** What may follow the brace being typed; `after` comes behind a name. */
export function offers(before: string, after: string, isTalk = false): Offer[] {
    const [, typed] = /\{([^{}]*)$/.exec(before) ?? [];
    if (typed === undefined) return [];
    if (/^\w*$/.test(typed)) return [['if ', 'if Card: words | other words'], ['hint ', 'hint word: explanation'], ...(isTalk ? [['take ', 'take Card'], ['back}', 'back: the answers beside this one again'], ['start}', 'start: the first answers again']] : [])]
        .filter(([insert]) => insert.startsWith(typed.toLowerCase())).map(([insert, label]) => ({ label, insert: insert.slice(typed.length), cut: 0 }));
    const [, what, rest] = /^(if|take)\s+(.*)$/i.exec(typed) ?? [];
    if (!what || /^(?:"[^"]*"|[^":])*:/.test(rest)) return [];
    const word = rest.split(/\b(?:not|and|or)\s+|[,(]\s*/i).at(-1)!;
    const known = what === 'if' ? memories().filter(({ name }) => name.toLowerCase().startsWith(word.toLowerCase())).slice(0, 4).map(({ name }) => ({ label: name, insert: name + after, cut: word.length })) : [];
    return [...known, ...suggest(word).filter((one) => what === 'if' || one.kind === 'choice').map(({ text }) => ({ label: text.replace(/^"|"$/g, ''), insert: text + (what === 'take' ? '}' : after), cut: word.length })).filter(({ label }) => !known.some((one) => one.label === label))];
}
