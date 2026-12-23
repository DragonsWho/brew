// The rules of the game for the author's own AI: the game as a text, the task, and its answer as a list of changes that the author
// looks through before any of them is made. The words are those the author sees: prices, needs, what happens when a card is taken.
import { app, choiceMap, rowMap } from '$core/store/state/app.svelte';
import { plainText } from '$core/store/text/html';
import type { Choice, PointType, Row, Score } from '$core/store/types';
import { isOnBar } from '$lib/analysis/money';
import { cardsOf, deedsOf, isMemory, othersOf, remembered } from './deeds';
import { rowName } from './labels';
import { dropPrice, putPrice, repriceScore, canReprice } from './objects';
import { canChangeCases, priceSet } from './price-cases';
import { nameGroups } from './requirements';
import { namesNow, readRules, writeRules } from './rule-text';
import { addChoice } from './rows';

const tidy = (html: string | undefined) => plainText(html ?? '').replace(/\s+/g, ' ').trim();
const cut = (text: string, most: number) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text);
const nameOf = (point: PointType) => point.name.trim() || point.id;
/** Looked up once for a whole game. */
let names: ReturnType<typeof namesNow> | undefined;
const say = (rules: Choice['requireds'] | undefined) => !rules?.length ? '' : writeRules(rules, names ?? namesNow()).text.trim().split('\n').filter(Boolean).join('; ');

/** "costs 5 Gold (3 when "Map"), gives 2 Karma". */
export function sayPrices(choice: Choice): string {
    const said = new Set<Score>();
    return (choice.scores ?? []).filter((score) => !isMemory(score)).flatMap((score) => {
        const point = app.pointTypes.find(({ id }) => id === score.id);
        if (!point || said.has(score)) return [];
        const set = priceSet(choice, score) ?? { base: score, cases: [] };
        for (const one of [set.base, ...set.cases.map((x) => x.score)]) said.add(one);
        const { base, cases } = set, isGain = base.value < 0, amount = (one: Score) => (one.isRandom ? `${one.minValue} to ${one.maxValue}` : one.useExpression ? `{${one.expValue}}` : `${isGain ? -one.value : one.value}`);
        const when = [...cases.map(({ score, when }) => `${amount(score)} when ${say(when)}`), ...(!cases.length && base.requireds?.length ? [`only when ${say(base.requireds)}`] : [])];
        return [`${isGain ? 'gives' : 'costs'} ${amount(base)} ${nameOf(point)}${when.length ? ` (${when.join('; ')})` : ''}`];
    }).join(', ');
}
function sayDeeds(choice: Choice): string {
    const list = (key: 'activateThisChoice' | 'deactivateThisChoice') => cardsOf(choice, key).map(({ name, uses }) => `"${name.trim()}"${uses ? ` ×${uses}` : ''}`).join(', ');
    const said = deedsOf(choice).map((kind) => ({
        takes: () => `takes ${choice.isActivateRandom ? `${choice.numActivateRandom} at random of ` : ''}${list('activateThisChoice')}`, drops: () => `drops ${list('deactivateThisChoice')}`,
        more: () => `allows ${choice.numbAddToAllowChoice} more in ${(choice.idOfAllowChoice ?? []).map((id) => `"${rowMap.has(id) ? rowName(rowMap.get(id)!) : id}"`).join(', ')}`,
        ask: () => `asks the player "${tidy(choice.wordPromptText)}" for the word ${choice.idOfTheTextfieldWord}`, word: () => `turns the word ${choice.idOfTheTextfieldWord} into "${tidy(choice.wordChangeSelect)}"`,
        scroll: () => '', back: () => '', clear: () => 'clears all choices',
    })[kind]());
    return [...said, ...remembered(choice).map(({ id }) => `remembers "${app.pointTypes.find((point) => point.id === id)?.name}"`), ...othersOf(choice)].filter(Boolean).join(', ');
}

export interface Shown { /** All rows without it. */ rows?: Row[]; texts: 'full' | 'short' | 'none'; notes?: string[]; /** How many real players have each card, and how many there are. */ taken?: { count: Map<string, number>; of: number } }
/** The game as a text: readable for people, exact enough to answer with ids. */
export function gameText(shown: Shown): string {
    names = namesNow();
    try { return written(shown); } finally { names = undefined; }
}
function written({ rows = app.rows, texts, notes = [], taken }: Shown): string {
    const lines: string[] = [], most = texts === 'full' ? Infinity : 140;
    const text = (html: string | undefined) => (texts === 'none' ? '' : cut(tidy(html), most));
    lines.push('## Points');
    for (const point of app.pointTypes) lines.push(`- ${nameOf(point)}: starts with ${point.initValue ?? 0}${point.belowZeroNotAllowed ? ', cannot go below 0' : ''}${point.editorMemory ? ', a memory the player never sees' : !isOnBar(point) ? ', hidden from the player' : ''}`);
    if (app.words.length) lines.push('', '## Words the texts change', ...app.words.map(({ id, replaceText }) => `- ${id}${replaceText ? `, at first "${tidy(replaceText)}"` : ''}`));
    const shared = app.globalRequirements ?? [];
    if (shared.length) lines.push('', '## Shared requirements', ...shared.map(({ id, name, requireds }) => `- "${name || id}": ${say(requireds)}`));
    for (const row of rows) {
        if (row.isResultRow || row.isGroupRow) continue;
        const limit = row.allowedChoices > 0 ? `the player takes at most ${row.allowedChoices}` : row.isInfoRow ? 'only to read' : 'the player takes any number';
        lines.push('', `## Row [${row.id}] ${rowName(row)}`, [limit, row.requireds?.length ? `is there when ${say(row.requireds)}` : ''].filter(Boolean).join('; '));
        if (text(row.titleText)) lines.push(text(row.titleText));
        for (const choice of row.objects) {
            const facts = [sayPrices(choice), choice.isNotSelectable ? 'cannot be clicked' : choice.isSelectableMultiple ? `up to ${choice.numMultipleTimesPluss ?? '?'} times` : '', choice.requireds?.length ? `needs ${say(choice.requireds)}` : '', sayDeeds(choice) && `when taken: ${sayDeeds(choice)}`, taken && !choice.isNotSelectable ? `taken by ${taken.count.get(choice.id) ?? 0} of ${taken.of}` : ''].filter(Boolean).join(' | ');
            lines.push(`- [${choice.id}] **${tidy(choice.title) || '(no title)'}**${facts ? ` – ${facts}` : ''}${text(choice.text) ? `\n  ${text(choice.text)}` : ''}`);
            for (const addon of choice.addons ?? []) if (tidy(addon.title) || text(addon.text) || addon.requireds?.length) lines.push(`  - part "${tidy(addon.title)}"${addon.requireds?.length ? `, there when ${say(addon.requireds)}` : ''}${text(addon.text) ? `: ${text(addon.text)}` : ''}`);
        }
    }
    if (notes.length) lines.push('', '## What the editor has noticed', ...notes.map((note) => `- ${note}`));
    return lines.join('\n');
}

export const WISHES: [string, string][] = [
    ['Balance', 'Look at the balance: which cards are too dear or too cheap for what they give, where do the points run out, which choice is no choice? Change prices where it helps.'],
    ['Holes', 'Look for holes in the rules: cards that can be had together and should not, needs that are missing, cards nobody can reach, ways to get points without end.'],
    ['Links', 'Which cards should know of each other? Suggest needs, discounts and bans that make the choices feel like one story.'],
    ['More cards', 'What is missing? Suggest a few new cards in the voice of my texts, with prices that fit.'],
];
const FORM = `{
  "notes": "what you have found, in a few sentences for the author",
  "changes": [
    { "card": "id", "price": { "Gold": 4 }, "why": "one short sentence" },
    { "card": "id", "needs": "\\"The old key\\"\\nnot \\"Elf\\"", "why": "…" },
    { "card": "id", "title": "…", "text": "…", "why": "…" },
    { "row": "id", "takes": 2, "why": "…" },
    { "points": "Gold", "start": 25, "why": "…" },
    { "add": "id of the row", "title": "…", "text": "…", "price": { "Gold": 3 }, "needs": "…", "why": "…" }
  ]
}`;
const RULES = `price: what the card takes, by the name of the points; below zero it gives; null takes the price off. Only the common price: what it is in special cases stays.
needs: replaces all requirements of the card. One a line, all of them count: "Card"; not "Card"; "A" or "B"; 2 of ("A", "B", "C"); Gold >= 5; taken(row "Places") >= 2; if "A": not "B". Titles or ids in quotes. A line "keep 1" stands for a rule this text cannot say: leave it where it is. "" takes all off.
takes: how many cards the player may take from the row, 0 for any number.
start: how many of these points the player starts with.
Leave out what should stay as it is. Few changes that matter are better than many.`;

export function logicTask(wish: string, shown: Shown): string {
    return `This is my interactive CYOA: rows of cards the player takes, cards cost or give points, need or forbid others. Every card and row has its id in [brackets].

What I want from you: ${wish.trim() || WISHES[0][1]}

Answer with one JSON object of this form and nothing else:
${FORM}

${RULES}

# The game
${gameText(shown)}`;
}
export const askAgain = (wish: string) => `${wish.trim() || 'Look at it once more: do the changes hold together?'}\nAnswer with one JSON object of the same form again, only with the changes that are new.`;

// ---- the answer ----
/** One change as the author reads it; `make` does it. `problem`: it cannot be made. */
export interface Change { where: string; id?: string; what: string; before: string; after: string; why: string; problem?: string; make: () => void }
const text = (value: unknown, most = 20000) => (typeof value === 'string' ? value.slice(0, most) : undefined);
const encode = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function findCard(id: string): Choice | undefined {
    const known = choiceMap.get(id)?.choice as Choice | undefined;
    if (known) return known;
    const named = app.rows.flatMap((row) => row.objects).filter((choice) => tidy(choice.title).toLowerCase() === id.toLowerCase());
    return named.length === 1 ? named[0] : undefined;
}
const findRow = (id: string) => rowMap.get(id) ?? app.rows.find((row) => rowName(row).toLowerCase() === id.toLowerCase());
const findPoints = (name: string) => app.pointTypes.find((point) => point.id === name || nameOf(point).toLowerCase() === name.trim().toLowerCase());
const saysAmount = (value: number) => (value < 0 ? `gives ${-value}` : `costs ${value}`);

/** The price that is changed by one number, or why it is not that simple. */
function priceOf(choice: Choice, point: PointType): { score?: Score; problem?: string } {
    const all = (choice.scores ?? []).filter(({ id }) => id === point.id);
    if (!all.length) return {};
    const set = all.map((score) => priceSet(choice, score)).find((one) => one && 1 + one.cases.length === all.length);
    if (!set) return { problem: 'It has several prices of this kind: change them on the card' };
    if (set.base.isRandom || set.base.useExpression) return { problem: 'Its price is rolled or counted: change it on the card' };
    if (!canReprice(choice, set.base) || set.cases.length && !canChangeCases(choice, set)) return { problem: 'It is taken now with a discount: clear the play first' };
    return { score: set.base };
}
function needsFrom(value: string, choice?: Choice) {
    const old = choice?.requireds ?? [], { kept } = writeRules(old);
    return value.trim() ? readRules(value, old, kept) : [];
}

/** The one JSON object of an answer, whatever stands around it. */
export function jsonOf(answer: string): any {
    const from = answer.indexOf('{'), to = answer.lastIndexOf('}');
    if (from < 0 || to < from) throw new Error('There is no { … } in it. Ask for the JSON object alone.');
    try { return JSON.parse(answer.slice(from, to + 1)); } catch (error) { throw new Error(`The JSON is broken: ${(error as Error).message}`); }
}
export function readAnswer(answer: string): { notes: string; changes: Change[] } {
    const data = jsonOf(answer);
    if (!Array.isArray(data.changes)) throw new Error('It has no list "changes".');
    const changes: Change[] = [];
    for (const one of data.changes.slice(0, 300)) {
        if (!one || typeof one !== 'object') continue;
        const why = text(one.why, 400) ?? '';
        const add = (change: Omit<Change, 'why'>) => changes.push({ why, ...change });
        const lost = (kind: string, id: unknown) => add({ where: `${id}`.slice(0, 80), what: '', before: '', after: '', problem: `There is no ${kind} of this name`, make: () => {} });
        if (one.points !== undefined) {
            const point = findPoints(`${one.points}`), start = Number(one.start);
            if (!point) lost('kind of points', one.points);
            else if (Number.isFinite(start)) add({ where: nameOf(point), what: 'at the start', before: `${point.initValue ?? 0}`, after: `${start}`, make: () => { point.startingSum += start - (point.initValue ?? 0); point.initValue = start; } });
        } else if (one.row !== undefined) {
            const row = findRow(`${one.row}`), takes = Math.trunc(Number(one.takes)), many = (n: number) => (n > 0 ? `at most ${n}` : 'any number');
            if (!row) lost('row', one.row);
            else if (takes >= 0) add({ where: rowName(row), what: 'the player takes', before: many(row.allowedChoices), after: many(takes), make: () => { row.allowedChoices = takes; } });
        } else if (one.add !== undefined) {
            const row = findRow(`${one.add}`), title = text(one.title, 300) ?? '', prices = pricesFrom(one.price);
            if (!row) { lost('row', one.add); continue; }
            let problem = prices.problem;
            if (one.needs) try { needsFrom(`${one.needs}`); } catch (error) { problem = (error as Error).message; }
            add({ where: rowName(row), what: 'new card', before: '', after: [`“${title}”`, ...prices.list.map(([point, value]) => `${saysAmount(value ?? 0)} ${nameOf(point)}`), ...(one.needs ? [`needs ${`${one.needs}`.replace(/\n/g, '; ')}`] : []), cut(text(one.text) ?? '', 200)].filter(Boolean).join(' – '), problem, make: () => {
                addChoice(row);
                const choice = row.objects.at(-1)!;
                Object.assign(choice, { title: encode(title), text: encode(text(one.text) ?? '').replace(/\n/g, '<br>') });
                for (const [point, value] of prices.list) if (value) putPrice(choice, point.id, value);
                if (one.needs) choice.requireds = needsFrom(`${one.needs}`, choice);
                nameGroups(choice.requireds);
            } });
        } else if (one.card !== undefined) {
            const choice = findCard(`${one.card}`);
            if (!choice) { lost('card', one.card); continue; }
            const at = { where: tidy(choice.title) || choice.id, id: choice.id };
            const prices: { before: string; after: string; make: () => void }[] = [];
            for (const [name, value] of Object.entries(one.price && typeof one.price === 'object' ? one.price : {})) {
                const point = findPoints(name), amount = value === null ? null : Number(value);
                const fail = (problem: string) => add({ ...at, what: 'price', before: '', after: `${value} ${name}`, problem, make: () => {} });
                if (!point) { fail('There are no points of this name'); continue; }
                if (amount !== null && !Number.isFinite(amount)) { fail('This is not a number'); continue; }
                const { score, problem } = priceOf(choice, point);
                if (problem) { fail(problem); continue; }
                if ((score?.value ?? null) === amount) continue;
                prices.push({ before: score ? `${saysAmount(score.value)} ${nameOf(point)}` : '', after: amount === null ? score && !prices.length && Object.keys(one.price).length === 1 ? 'free' : `no ${nameOf(point)}` : `${saysAmount(amount)} ${nameOf(point)}`, make: () => {
                    const now = priceOf(choice, point).score;
                    if (amount === null) { if (now) dropPrice(choice, now); } else if (now) repriceScore(choice, now, amount);
                    else putPrice(choice, point.id, amount);
                } });
            }
            if (prices.length) add({ ...at, what: 'price', before: prices.map(({ before }) => before).filter(Boolean).join(', '), after: prices.map(({ after }) => after).join(', '), make: () => prices.forEach(({ make }) => make()) });
            if (typeof one.needs === 'string') {
                let problem: string | undefined, after = '';
                try { after = say(needsFrom(one.needs, choice)); } catch (error) { problem = (error as Error).message; after = one.needs.replace(/\n/g, '; '); }
                if (problem || after !== say(choice.requireds)) add({ ...at, what: 'needs', before: say(choice.requireds) || 'nothing', after: after || 'nothing', problem, make: () => { choice.requireds = needsFrom(one.needs, choice); nameGroups(choice.requireds); } });
            }
            for (const key of ['title', 'text'] as const) {
                const value = text(one[key]);
                if (value === undefined || value.trim() === tidy(choice[key])) continue;
                add({ ...at, what: key, before: cut(tidy(choice[key]), 200), after: cut(value, 400), make: () => { choice[key] = encode(value).replace(/\n/g, '<br>'); } });
            }
        }
    }
    return { notes: text(data.notes, 4000) ?? '', changes };
}
function pricesFrom(value: unknown): { list: [PointType, number | null][]; problem?: string } {
    const list: [PointType, number | null][] = [];
    for (const [name, amount] of Object.entries(value && typeof value === 'object' ? value : {})) {
        const point = findPoints(name);
        if (!point) return { list, problem: `There are no points “${name}”` };
        if (Number.isFinite(Number(amount))) list.push([point, Number(amount)]);
    }
    return { list };
}
