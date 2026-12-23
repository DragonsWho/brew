// Hands the plays out to workers and puts together what they have seen. The open game has no part in it.
import { lighten } from './project';
import { addTally, statsOf, type Tally } from './tally';
import { STYLES, type PlayOptions, type Stats, type Style } from './types';
import type { Order } from './worker';

/** More would only take the computer from the author. */
const MOST = 4;

const hire = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const unfit = (event: ErrorEvent) => new Error(event.message || 'This browser cannot run the players.');

/** One play that goes on from what `code` has taken ('' for nothing); gives the code of the finished one. */
export async function playOn(project: any, code: string, { style = 'random', seed = Math.floor(Math.random() * 2 ** 31), maxMs = 20_000 }: { style?: Style; seed?: number; maxMs?: number } = {}): Promise<string> {
    const worker = hire();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await new Promise<string>((resolve, reject) => {
            timer = setTimeout(() => reject(new Error('The game did not come to an end.')), maxMs);
            worker.onerror = (event) => reject(unfit(event));
            worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.code);
            worker.postMessage({ project: lighten(project), plays: [{ run: 0, style }], seed, from: code } satisfies Order);
        });
    } finally {
        clearTimeout(timer);
        worker.terminate();
    }
}

export async function play(project: any, { runs = 300, styles = STYLES, seed = 1, maxMs = 20_000, onProgress, signal }: PlayOptions = {}): Promise<Stats> {
    const begun = performance.now(), light = lighten(project);
    const plays: Order['plays'] = Array.from({ length: runs }, (_, run) => ({ run, style: styles[run % styles.length] as Style }));
    const hands = Math.max(1, Math.min(MOST, (navigator.hardwareConcurrency || 2) - 1, Math.ceil(runs / 24)));
    const workers = Array.from({ length: hands }, hire);
    let timer: ReturnType<typeof setTimeout> | undefined, isCut = false, stop = () => {};
    try {
        const tallies = await new Promise<(Tally | undefined)[]>((resolve, reject) => {
            const done = workers.map(() => 0), last: (Tally | undefined)[] = workers.map(() => undefined);
            stop = () => reject(new DOMException('Aborted', 'AbortError'));
            if (signal?.aborted) return stop();
            signal?.addEventListener('abort', stop);
            timer = setTimeout(() => { isCut = true; resolve(last); }, maxMs);
            let open = hands;
            workers.forEach((worker, i) => {
                const own = plays.filter(({ run }) => Math.floor(run / styles.length) % hands === i);
                worker.onerror = (event) => reject(unfit(event));
                worker.onmessage = ({ data }) => {
                    if (data.error) return reject(new Error(data.error));
                    done[i] = data.done;
                    if (data.tally) last[i] = data.tally;
                    onProgress?.(done.reduce((a, b) => a + b, 0), runs);
                    if (data.done === own.length && !--open) resolve(last);
                };
                worker.postMessage({ project: light, plays: own, seed } satisfies Order);
            });
        });
        const all = tallies.filter((tally) => tally !== undefined);
        if (!all.length) throw new Error('The game is too large to be played in this time.');
        return statsOf(all.reduce(addTally), { seed, isCut, ms: Math.round(performance.now() - begun) });
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', stop);
        for (const worker of workers) worker.terminate();
    }
}
