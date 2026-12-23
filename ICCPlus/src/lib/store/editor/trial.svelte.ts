// What the automatic players (lib/analysis) have found, kept while the panel is closed. Nobody plays unasked: opening Hints or Numbers asks.
import { authorProject, findings, play, type Finding, type Stats } from '$lib/analysis';
import { checkGame, type Problem } from './check-game';
import { history } from './history.svelte';

class Trial {
    stats = $state.raw<Stats>();
    hints = $state.raw<Finding[]>([]);
    problems = $state.raw<Problem[]>([]);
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
            const stats = await play(project, { signal: stop.signal, onProgress: (done, runs) => { if (this.#stop === stop) this.done = done / runs; } });
            if (this.#stop !== stop) return;
            Object.assign(this, { stats, hints: findings(stats, project) });
            this.#turn = turn;
        } catch (e) {
            if (this.#stop === stop && (e as Error).name !== 'AbortError') this.error = (e as Error).message;
        } finally { if (this.#stop === stop) this.done = this.#stop = undefined; }
    }
    stop() {
        this.#stop?.abort();
        this.#stop = this.done = undefined;
    }
    forget() {
        this.stop();
        Object.assign(this, { stats: undefined, hints: [], problems: [], error: '' });
    }
    /** For the author's AI. */
    notes = $derived([...this.problems.map(({ name, text }) => `“${name}”: ${text}`), ...this.hints.map(({ text, why }) => `${text}${why ? ` (${why})` : ''}`)].slice(0, 60));
}
export const trial = new Trial();
