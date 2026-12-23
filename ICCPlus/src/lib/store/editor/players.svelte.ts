// Players the author's AI has thought up: who they are and which cards they would take. The editor takes the cards by the rules
// (analysis/player.ts, follow) and tells what each could not have. They stay in the project, so that new prices are tried on the same people.
import { app, choiceMap, pointTypeMap, rowMap } from '$core/store/state/app.svelte';
import type { Choice } from '$core/store/types';
import { authorProject, follow, type Followed, type Pick, type Refused } from '$lib/analysis';
import { findCard, gameText, jsonOf, type Shown } from './agent-logic';
import { closeStep, history } from './history.svelte';
import { choiceName, rowName } from './labels';

export interface Player { name: string; who: string; said: string; picks: Pick[]; /** Names in the answer that are no card. */ unknown: string[] }

const FORM = `{
  "builds": [
    { "name": "two or three words", "who": "who this player is and what they want, one sentence", "cards": ["id", "id", "id x3"], "said": "what they would tell the author afterwards: what was hard to choose, too dear, missing, boring" }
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
        case 'dear': return `costs ${price} ${name(point!)}, ${left} left`;
        case 'needs': return rules || 'its rules are not met';
        case 'row': return `its section is closed${rules ? `: ${rules}` : ''}`;
        case 'full': return 'the row allows no more';
        case 'hand': return 'cannot be clicked';
        case 'lost': return 'another card took it away again';
        case 'dead': return 'the click does nothing';
        case 'gone': return 'deleted since';
    }
}

class Players {
    list = $derived((app.editorPlayers ?? []) as Player[]);
    results = $state.raw<Followed[]>([]);
    isBusy = $state(false);
    error = $state('');
    #turn = $state(-1);
    #of?: unknown;
    isOld = $derived(this.results.length > 0 && this.#turn !== history.turn);

    async run() {
        if (this.isBusy || !this.list.length) return;
        Object.assign(this, { isBusy: true, error: '' });
        const { list } = this, { turn } = history;
        try {
            const results = await follow(authorProject(), $state.snapshot(list).map(({ picks }) => picks));
            if (list !== this.list) return;
            this.results = results;
            this.#turn = turn;
            this.#of = app.editorGameId;
        } catch (e) { this.error = (e as Error).message; } finally { this.isBusy = false; }
    }
    /** When the panel is opened: another game, or never played. */
    wake() {
        if (this.#of !== app.editorGameId || this.results.length !== this.list.length) this.results = [];
        if (this.list.length && (!this.results.length || this.isOld)) void this.run();
    }
    take(answer: string) {
        app.editorPlayers = readPlayers(answer);
        closeStep(true); // or the answer itself makes the builds look old
        this.results = [];
        return this.run();
    }
    forget() {
        delete app.editorPlayers;
        Object.assign(this, { results: [], error: '' });
    }
    /** How many of them have each card; only cards a player can click. */
    #count = $derived.by(() => {
        const n = new Map<string, number>();
        for (const { taken } of this.results) for (const id of taken) n.set(id, (n.get(id) ?? 0) + 1);
        return n;
    });
    #cards = $derived(app.rows.filter((row) => !row.isResultRow && !row.isGroupRow && !row.isInfoRow).flatMap((row) => row.objects).filter((card) => !card.isNotSelectable));
    /** Taken by nearly everybody although it costs something, and by nobody. */
    favourites = $derived(this.results.length < 5 ? [] : this.#cards.filter((card) => (this.#count.get(card.id) ?? 0) >= this.results.length * .8 && card.scores.some((score) => score.value > 0)).map(({ id }) => ({ id, n: this.#count.get(id)! })));
    unwanted = $derived(this.results.length < 5 ? [] : this.#cards.filter((card) => !this.#count.has(card.id)).map(({ id }) => id));
}
export const players = new Players();
