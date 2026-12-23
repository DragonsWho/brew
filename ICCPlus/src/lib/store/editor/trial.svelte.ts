// What the automatic players (lib/analysis) have found, kept while the panel is closed. Nobody plays unasked: opening Hints or Numbers asks.
import { app } from '$core/store/state/app.svelte';
import { authorProject, findings, play, unsurePoints, type Finding, type Stats } from '$lib/analysis';
import { checkGame, type Problem } from './check-game';
import { closeStep, history } from './history.svelte';

class Trial {
    stats = $state.raw<Stats>();
    hints = $state.raw<Finding[]>([]);
    problems = $state.raw<Problem[]>([]);
    /** Points of which only the author knows whether a player may owe them. */
    unsure = $state.raw<string[]>([]);
    /** 0–1 while they play. */
    done = $state<number>();
    error = $state('');
    #turn = $state(-1);
    #stop?: AbortController;
    isOld = $derived(!!this.stats && this.#turn !== history.turn);

    async run() {
        this.stop();
        const stop = this.#stop = new AbortController(), { turn } = history;
        Object.assign(this, { done: 0, error: '', problems: checkGame() });
        try {
            const project = authorProject();
            this.unsure = unsurePoints(project);
            const stats = await play(project, { signal: stop.signal, onProgress: (done, runs) => { if (this.#stop === stop) this.done = done / runs; } });
            if (this.#stop !== stop) return;
            Object.assign(this, { stats, hints: findings(stats, project) });
            this.#turn = turn;
        } catch (e) {
            if (this.#stop === stop && (e as Error).name !== 'AbortError') this.error = (e as Error).message;
        } finally { if (this.#stop === stop) this.done = this.#stop = undefined; }
    }
    /** The answer is kept in the project; asked once. */
    decide(id: string, isBudget: boolean) {
        const point = app.pointTypes.find((one) => one.id === id);
        if (point) point.editorIsBudget = isBudget;
        closeStep(true); // or the answer itself makes the plays look old
        this.unsure = this.unsure.filter((one) => one !== id);
        if (!this.unsure.length) void this.run();
    }
    stop() {
        this.#stop?.abort();
        this.#stop = this.done = undefined;
    }
    forget() {
        this.stop();
        Object.assign(this, { stats: undefined, hints: [], problems: [], unsure: [], error: '' });
    }
    /** For the author's AI. */
    notes = $derived([...this.problems.map(({ name, text }) => `“${name}”: ${text}`), ...this.hints.map(({ text, why }) => `${text}${why ? ` (${why})` : ''}`)].slice(0, 60));
}
export const trial = new Trial();
