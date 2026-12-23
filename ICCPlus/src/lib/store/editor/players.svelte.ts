// Builds the game is tried on: those players have posted on cyoa.cafe, and those of players the author's AI has thought up. The editor takes
// the cards by the rules (analysis/player.ts, follow) and tells what cannot be had, before and after a change of the game.
import { app, choiceMap, pointTypeMap, rowMap, variableMap } from '$core/store/state/app.svelte';
import type { Choice } from '$core/store/types';
import { authorProject, follow, isOnBar, reload, type Followed, type Pick, type Refused } from '$lib/analysis';
import { cafeBuilds } from '$lib/compat/cafe-builds';
import { findCard, gameText, jsonOf, type Shown } from './agent-logic';
import { closeStep, history } from './history.svelte';
import { choiceName, rowName } from './labels';

export interface Player { name: string; who: string; said: string; picks: Pick[]; /** Names in the answer that are no card. */ unknown: string[]; /** The build of a real player. */ code?: string }

const FORM = `{
  "builds": [
    { "name": "two or three words", "who": "who this player is and what they want, one sentence", "cards": ["id", "id", "id x3"], "said": "what they would tell the author afterwards: did the points last to the end, what was too dear, what was hard to choose, missing, boring" }
  ]
}`;
export function playersTask(wish: string, shown: Shown): string {
    return `This is my interactive CYOA: rows of cards the player takes, cards cost or give points, need or forbid others. Every card and row has its id in [brackets].

What I want from you: play it as ten different people would. Think of the people first: what they like, who they want to become in this world. They read the texts and choose by them, not by the numbers alone. Among them somebody who plays for power, somebody who plays for the story, somebody who takes few drawbacks, somebody with a strange idea.${wish.trim() ? `\n${wish.trim()}` : ''}

Go through the game from top to bottom for each of them and keep to the rules:
- count the points; nobody spends more than there is, even if the game would allow it;
- a row with "at most" allows that many cards; what a card needs must be taken, what it forbids must not;
- name every card the player clicks by its id, also those that cost nothing; "id x3" for a card taken three times;
- leave out cards that only turn the page.
Take as many cards as this person really would, up to the end of the game.

Answer with one JSON object of this form and nothing else:
${FORM}

# The game
${gameText(shown)}`;
}

export function readPlayers(answer: string): Player[] {
    const data = jsonOf(answer), text = (value: unknown, most: number) => (typeof value === 'string' ? value.trim().slice(0, most) : '');
    if (!Array.isArray(data.builds)) throw new Error('It has no list "builds".');
    const players = data.builds.slice(0, 30).flatMap((one: any, i: number): Player[] => {
        if (!Array.isArray(one?.cards)) return [];
        const picks = new Map<string, Pick>(), unknown: string[] = [];
        for (const said of one.cards.slice(0, 1000)) {
            const known = `${said}`.trim().replace(/^\[(.*)\]$/, '$1'), [, name, uses] = findCard(known) ? [, known, '1'] : /^\[?(.*?)\]?(?:\s*[x×*]\s*(\d+))?$/.exec(known)!;
            const id = choiceMap.has(name!) ? name! : findCard(name!)?.id;
            if (id) picks.set(id, { id, uses: Math.max(1, Math.min(100, Number(uses ?? 1))) });
            else unknown.push(known.slice(0, 80));
        }
        return picks.size ? [{ name: text(one.name, 60) || `Player ${i + 1}`, who: text(one.who, 400), said: text(one.said, 1000), picks: [...picks.values()], unknown }] : [];
    });
    if (!players.length) throw new Error('None of its builds names a card of this game.');
    return players;
}

/** Why a card could not be had, in the words of the author. */
export function whyNot({ how, by = [], point, price, left }: Refused): string {
    const name = (id: string) => choiceMap.has(id) ? `“${choiceName(choiceMap.get(id)!.choice as Choice)}”` : rowMap.has(id) ? `“${rowName(rowMap.get(id)!)}”` : pointTypeMap.has(id) ? pointTypeMap.get(id)!.name.trim() || id : id ? `“${id}”` : 'something else';
    const list = (sign: string) => [...new Set(by.filter((one) => one[0] === sign).map((one) => name(one.slice(1))))], most = (names: string[]) => names.length > 3 ? `${names.slice(0, 3).join(', ')} …` : names.join(', ');
    const needs = list('+'), against = list('-'), rules = [needs.length ? `needs ${most(needs)}` : '', against.length ? `not with ${most(against)}` : ''].filter(Boolean).join(', ');
    switch (how) {
        case 'dear': return !price ? `there are ${left} ${name(point!)}, and it may not go below zero` : `costs ${price} ${name(point!)}, ${left} left`;
        case 'needs': return rules || 'its rules are not met';
        case 'row': return `its section is closed${rules ? `: ${rules}` : ''}`;
        case 'full': return 'the row allows no more';
        case 'hand': return 'cannot be clicked';
        case 'lost': return 'another card took it away again';
        case 'dead': return 'the click does nothing';
        case 'gone': return 'deleted since';
    }
}

/** A crowd of players and what the game gives them now. */
class Crowd {
    list = $state.raw<Player[]>([]);
    results = $state.raw<Followed[]>([]);
    /** What they could have when they came: later changes of the game are measured against it. */
    #first = $state.raw<Followed[]>([]);
    isBusy = $state(false);
    error = $state('');
    #turn = $state(-1);
    isOld = $derived(this.results.length > 0 && this.#turn !== history.turn);

    async run() {
        if (this.isBusy || !this.list.length) return;
        Object.assign(this, { isBusy: true, error: '' });
        const { list } = this, { turn } = history;
        try {
            const project = authorProject(), results = await (list[0].code === undefined ? follow(project, list.map(({ picks }) => picks)) : reload(project, list.map(({ code }) => code!)));
            if (list !== this.list) return;
            if (!this.#first.length) this.#first = results;
            this.results = results;
            this.#turn = turn;
        } catch (e) { this.error = (e as Error).message; } finally { this.isBusy = false; }
    }
    set(list: Player[]) {
        this.#first = this.results = [];
        this.list = list;
        return this.run();
    }
    /** When the panel is opened. `kept`: the list of this game, if the project has one. */
    wake(kept: Player[] = []) {
        if (kept.length && kept.length !== this.list.length) return void this.set(kept);
        if (this.isOld) void this.run();
    }
    /** Builds that did not fit when they came: of another version of the game, or with cheats. They count for nothing. */
    odd = $derived(this.#first.flatMap(({ refused }, at) => (refused.length ? [{ at, lost: refused }] : [])));
    /** Those that did fit, */
    sound = $derived(this.results.filter((_, i) => !this.#first[i]?.refused.length));
    /** and of them those that do not any more. */
    broken = $derived(this.results.flatMap(({ refused }, at) => (refused.length && !this.#first[at]?.refused.length ? [{ at, lost: refused }] : [])));
    count = $derived.by(() => {
        const n = new Map<string, number>();
        for (const { taken } of this.sound) for (const id of taken) n.set(id, (n.get(id) ?? 0) + 1);
        return n;
    });
    /** Points on the bar when the players were done: the middle one, the least and the most, and how many are below zero. */
    ends = $derived(!this.sound.length ? [] : app.pointTypes.filter((point) => !point.editorMemory && isOnBar(point)).map((point) => {
        const left = this.sound.map((one) => one.left[point.id] ?? 0).sort((a, b) => a - b);
        return { id: point.id, name: point.name.trim() || point.id, start: Number(point.initValue ?? 0), middle: left[left.length >> 1], least: left[0], most: left.at(-1)!, below: left.filter((x) => x < 0).length };
    }));
}
/** Those an AI has thought up: kept in the project. */
export const players = new Crowd();
export function takePlayers(answer: string) {
    const list = readPlayers(answer);
    app.editorPlayers = list;
    closeStep(true); // or the answer itself makes the builds look old
    return players.set(list);
}
/** Those who have posted their build on cyoa.cafe: fetched anew each time, the project keeps the link alone. */
export const cafe = new Crowd();
/** Another game is opened. */
export const forgetCrowds = () => { void players.set([]); void cafe.set([]); };
export const cafeGame = $state<{ title: string; total: number }>({ title: '', total: 0 });
/** "elf/ON#2,bow" → the cards; what is a row button or a variable is none, `unknown` is not in this game. */
export function picksOf(code: string): { picks: Pick[]; unknown: string[] } {
    const picks: Pick[] = [], unknown: string[] = [];
    for (const entry of code.split(',').filter(Boolean)) {
        const [id] = entry.split('/');
        if (choiceMap.has(id)) picks.push({ id, uses: Math.max(1, Number(/\/ON#(\d+)/.exec(entry)?.[1] ?? 1)) });
        else if (!rowMap.has(id) && !variableMap.has(id)) unknown.push(id);
    }
    return { picks, unknown };
}
export async function fetchPlayers(link: string) {
    cafe.error = '';
    const { title, total, codes } = await cafeBuilds(link);
    // Two or three cards are somebody trying the button out.
    const list = codes.map((code) => ({ code, ...picksOf(code) })).filter(({ picks, unknown }) => picks.length >= 5 && picks.length > unknown.length).map((one, i) => ({ name: `Build ${i + 1}`, who: '', said: '', ...one }));
    if (!list.length) throw new Error(codes.length ? 'The builds there are of another game or of another engine.' : 'Nobody has posted a build of this game yet.');
    Object.assign(cafeGame, { title, total });
    app.editorCafeLink = link.trim();
    closeStep(true);
    await cafe.set(list);
}
/** For the author's AI: what real players have done. */
export const cafeNotes = () => !cafe.sound.length ? [] : [`${cafe.sound.length} real players have posted their builds; "taken by" on a card counts them.`,
    ...cafe.ends.map(({ name, start, middle, least, most, below }) => `${name}: they begin with ${start} and end with ${middle} in the middle (${least} to ${most})${below ? `, ${below} of them below zero` : ''}.`)];
